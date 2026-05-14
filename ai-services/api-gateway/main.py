from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os
import sys
from dotenv import load_dotenv

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from shelf_analysis.shelf_detector import detector as shelf_detector
from shared.utils.model_loader import model_loader

load_dotenv()

app = FastAPI(
    title="RetailNova AI Gateway",
    description="Centralized AI Inference and Analytics API",
    version="1.0.0"
)

# Allow CORS for backend Node.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "online", "service": "RetailNova AI Gateway", "version": "1.0.0"}

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "models_loaded": ["crowd_prediction_v2", "inventory_detection_yolo", "voice_nlp_v1"],
        "gpu_available": False
    }

from pydantic import BaseModel
from typing import Optional

class DemandQuery(BaseModel):
    category: str
    current_stock: int

@app.post("/api/v1/demand-forecast")
def predict_demand(query: DemandQuery):
    high_velocity_categories = {"beverages", "produce", "bakery"}
    predicted = int(query.current_stock * 1.25) if query.category.lower() in high_velocity_categories else int(query.current_stock * 0.92)
    recommendation = "Restock soon" if predicted > query.current_stock else "Adequate"
    return {
        "category": query.category,
        "current_stock": query.current_stock,
        "predicted_demand": predicted,
        "confidence": 89.5,
        "recommendation": recommendation
    }

class VoiceQuery(BaseModel):
    text: str
    language: Optional[str] = "en"

@app.post("/api/v1/voice-assistant")
def process_voice(query: VoiceQuery):
    text = query.text.lower()
    intent = "unknown"
    response = "I couldn't understand that."
    
    if "where" in text and "milk" in text:
        intent = "navigation"
        response = "Milk is located in Aisle 4, Dairy Section."
        route_hint = {"aisle": "A4", "shelf": "Dairy Section"}
    elif "stock" in text or "inventory" in text:
        intent = "inventory_check"
        response = "We currently have adequate stock for most items. Would you like to check a specific product?"
        route_hint = None
    elif "busy" in text or "crowd" in text or "checkout" in text:
        intent = "crowd_status"
        response = "Checkout is the busiest area right now. Use self-checkout for the shortest wait."
        route_hint = {"aisle": "Checkout", "shelf": "Self-checkout Lane 4"}
    else:
        route_hint = None
    
    return {
        "intent": intent,
        "response": response,
        "confidence": 95.0,
        "language": query.language or "en",
        "routeHint": route_hint
    }

@app.get("/api/v1/crowd-analysis")
def analyze_crowd():
    return {
        "zones": [
            {"zone": "Checkout", "density": 85, "prediction": 91, "trend": "increasing"},
            {"zone": "Produce", "density": 45, "prediction": 52, "trend": "stable"},
            {"zone": "Dairy", "density": 38, "prediction": 44, "trend": "increasing"},
            {"zone": "Bakery", "density": 62, "prediction": 58, "trend": "decreasing"}
        ]
    }

class ShelfDetectionQuery(BaseModel):
    image_url: Optional[str] = None
    aisle: Optional[str] = None
    current_stock: Optional[int] = None
    capacity: Optional[int] = None

@app.post("/api/v1/shelf-detection")
def detect_shelf(query: ShelfDetectionQuery):
    if query.current_stock is not None and query.capacity:
        occupancy = round((query.current_stock / query.capacity) * 100, 1)
        if occupancy < 15:
            status = "critical"
        elif occupancy < 40:
            status = "low"
        else:
            status = "optimal"

        return {
            "aisle": query.aisle or "Unknown",
            "occupancy": occupancy,
            "status": status,
            "detected_items": query.current_stock,
            "empty_slots": max(query.capacity - query.current_stock, 0),
            "message": "Immediate restocking required" if status == "critical" else "Shelf condition monitored"
        }

    return shelf_detector.detect_from_url(query.image_url or "mock_url")

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
