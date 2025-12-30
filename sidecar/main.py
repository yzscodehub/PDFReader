"""
OCR Service - 基于 PaddleOCR 的文字识别服务
使用 FastAPI + WebSocket 提供实时 OCR 功能
支持 GPU 加速，自动回退到 CPU
"""
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from paddleocr import PaddleOCR
import base64
import io
import numpy as np
from PIL import Image
import cv2
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, asdict
import logging
import time

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def check_gpu_available() -> bool:
    """检查 GPU 是否可用"""
    try:
        import paddle
        if paddle.device.is_compiled_with_cuda():
            # 尝试实际分配 GPU 内存来验证
            paddle.set_device('gpu:0')
            test_tensor = paddle.zeros([1])
            del test_tensor
            logger.info("✓ GPU is available and working")
            return True
    except Exception as e:
        logger.warning(f"GPU check failed: {e}")
    return False

app = FastAPI(title="OCR Service", version="1.0.0")

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@dataclass
class OcrResult:
    """OCR 识别结果"""
    text: str
    box: List[List[float]]  # [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
    confidence: float


class OcrEngine:
    """OCR 引擎封装 - 支持 GPU 加速，自动回退 CPU"""
    
    def __init__(self, lang: str = 'ch', prefer_gpu: bool = True):
        self.lang = lang
        self.use_gpu = False
        self.device = 'cpu'
        self.ocr = None
        
        # 检测并尝试使用 GPU
        if prefer_gpu:
            self.use_gpu = check_gpu_available()
        
        self._init_ocr()
    
    def _init_ocr(self):
        """初始化 OCR 引擎"""
        self.device = 'gpu' if self.use_gpu else 'cpu'
        logger.info(f"Initializing PaddleOCR with lang={self.lang}, device={self.device}")
        
        try:
            import paddle
            if self.use_gpu:
                paddle.set_device('gpu:0')
            else:
                paddle.set_device('cpu')
            
            self.ocr = PaddleOCR(
                lang=self.lang,
                use_textline_orientation=True,
            )
            logger.info(f"✓ PaddleOCR initialized successfully on {self.device.upper()}")
        except Exception as e:
            if self.use_gpu:
                logger.warning(f"GPU initialization failed: {e}, falling back to CPU")
                self.use_gpu = False
                self._init_ocr()  # 递归重试 CPU
            else:
                raise
    
    def get_device_info(self) -> Dict[str, Any]:
        """获取设备信息"""
        return {
            'device': self.device,
            'use_gpu': self.use_gpu,
            'lang': self.lang
        }
    
    def preprocess(self, image: np.ndarray, enhance: bool = True) -> np.ndarray:
        """
        图像预处理：增强对比度、去噪
        
        Args:
            image: RGB 图像数组
            enhance: 是否进行增强处理
            
        Returns:
            处理后的图像数组
        """
        if not enhance:
            return image
        
        try:
            # 转灰度
            gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
            
            # 自适应直方图均衡化 (CLAHE)
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            enhanced = clahe.apply(gray)
            
            # 轻度去噪
            denoised = cv2.fastNlMeansDenoising(enhanced, h=10)
            
            # 转回 RGB
            return cv2.cvtColor(denoised, cv2.COLOR_GRAY2RGB)
        except Exception as e:
            logger.warning(f"Preprocessing failed: {e}, using original image")
            return image
    
    def recognize(
        self, 
        image: np.ndarray, 
        preprocess: bool = False,
        min_confidence: float = 0.5
    ) -> List[OcrResult]:
        """
        执行 OCR 识别
        
        Args:
            image: RGB 图像数组
            preprocess: 是否进行预处理
            min_confidence: 最小置信度阈值
            
        Returns:
            OCR 结果列表
        """
        if preprocess:
            image = self.preprocess(image)
        
        # 新版 PaddleOCR 使用 predict 方法
        result = self.ocr.predict(image)
        
        if not result:
            return []
        
        items = []
        
        try:
            # 新版返回格式: [{'rec_texts': [...], 'rec_scores': [...], 'dt_polys': [...], ...}]
            if isinstance(result, list) and len(result) > 0:
                res = result[0]
                
                if isinstance(res, dict):
                    # 新版字典格式
                    texts = res.get('rec_texts', [])
                    scores = res.get('rec_scores', [])
                    polys = res.get('dt_polys', [])
                    
                    for i, text in enumerate(texts):
                        if not text:
                            continue
                        
                        confidence = float(scores[i]) if i < len(scores) else 0.9
                        if confidence < min_confidence:
                            continue
                        
                        # dt_polys 是检测框，格式为 [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
                        if i < len(polys) and len(polys[i]) >= 4:
                            box = [[float(p[0]), float(p[1])] for p in polys[i][:4]]
                        else:
                            box = [[0, 0], [100, 0], [100, 20], [0, 20]]
                        
                        items.append(OcrResult(
                            text=str(text),
                            box=box,
                            confidence=confidence
                        ))
                elif isinstance(res, list):
                    # 旧版列表格式: [[box, (text, score)], ...]
                    for line in res:
                        if len(line) >= 2:
                            box_data, text_info = line[0], line[1]
                            text = text_info[0] if isinstance(text_info, tuple) else str(text_info)
                            confidence = float(text_info[1]) if isinstance(text_info, tuple) and len(text_info) > 1 else 0.9
                            
                            if confidence < min_confidence:
                                continue
                            
                            box = [[float(p[0]), float(p[1])] for p in box_data]
                            items.append(OcrResult(
                                text=text,
                                box=box,
                                confidence=confidence
                            ))
                            
            logger.info(f"Parsed {len(items)} text items")
                            
        except Exception as e:
            logger.error(f"Failed to parse OCR result: {e}")
            import traceback
            traceback.print_exc()
            return []
        
        # 按阅读顺序排序：先按 Y 坐标（行），再按 X 坐标（列）
        items.sort(key=lambda x: (round(x.box[0][1] / 20), x.box[0][0]))
        
        return items
    
    def get_full_text(self, results: List[OcrResult], line_threshold: float = 15.0) -> str:
        """
        将 OCR 结果合并为完整文本，保持段落结构
        
        Args:
            results: OCR 结果列表
            line_threshold: 行间距阈值
            
        Returns:
            合并后的文本
        """
        if not results:
            return ""
        
        lines = []
        current_line = []
        last_y = None
        
        for item in results:
            y = item.box[0][1]
            
            if last_y is not None and abs(y - last_y) > line_threshold:
                if current_line:
                    lines.append(' '.join(current_line))
                current_line = []
            
            current_line.append(item.text)
            last_y = y
        
        if current_line:
            lines.append(' '.join(current_line))
        
        return '\n'.join(lines)


# 全局 OCR 引擎实例
ocr_engine: Optional[OcrEngine] = None


def get_ocr_engine() -> OcrEngine:
    """获取或创建 OCR 引擎实例"""
    global ocr_engine
    if ocr_engine is None:
        ocr_engine = OcrEngine(lang='ch')
    return ocr_engine


def decode_base64_image(data: str) -> np.ndarray:
    """解码 Base64 图像"""
    # 处理 data URL 前缀
    if "," in data:
        data = data.split(",")[1]
    
    image_bytes = base64.b64decode(data)
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    return np.array(image)


@app.on_event("startup")
async def startup():
    """应用启动时初始化 OCR 引擎"""
    logger.info("Starting OCR Service...")
    get_ocr_engine()
    logger.info("OCR Service ready")


@app.get("/health")
async def health_check():
    """健康检查端点"""
    engine = get_ocr_engine()
    return {
        "status": "ok", 
        "service": "ocr",
        **engine.get_device_info()
    }


@app.get("/device")
async def device_info():
    """获取设备信息"""
    engine = get_ocr_engine()
    info = engine.get_device_info()
    
    # 添加更多详细信息
    try:
        import paddle
        info['paddle_version'] = paddle.__version__
        info['cuda_available'] = paddle.device.is_compiled_with_cuda()
        if info['cuda_available']:
            info['cuda_version'] = paddle.version.cuda()
    except:
        pass
    
    return info


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket OCR 端点"""
    await websocket.accept()
    client_id = id(websocket)
    logger.info(f"Client {client_id} connected")
    
    engine = get_ocr_engine()
    
    # 发送设备信息
    await websocket.send_json({
        "type": "device_info",
        **engine.get_device_info()
    })
    
    try:
        while True:
            # 接收 Base64 图像
            data = await websocket.receive_text()
            
            try:
                start_time = time.time()
                
                # 解码图像
                image = decode_base64_image(data)
                
                # 执行 OCR
                results = engine.recognize(image, preprocess=False, min_confidence=0.6)
                
                elapsed_ms = (time.time() - start_time) * 1000
                
                # 转换为字典列表
                response_data = [asdict(r) for r in results]
                
                logger.info(f"Client {client_id}: Found {len(results)} items in {elapsed_ms:.0f}ms ({engine.device.upper()})")
                
                # 发送结果
                await websocket.send_json(response_data)
                
            except Exception as e:
                logger.error(f"Client {client_id}: Error processing image: {e}")
                await websocket.send_json({"error": str(e)})
                
    except WebSocketDisconnect:
        logger.info(f"Client {client_id} disconnected")
    except Exception as e:
        logger.error(f"Client {client_id}: Connection error: {e}")


if __name__ == "__main__":
    uvicorn.run(
        app, 
        host="127.0.0.1", 
        port=9000,
        log_level="info"
    )
