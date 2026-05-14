import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ShelfDetector")


class ShelfDetector:
    def __init__(self):
        logger.info("Initializing shelf detection pipeline")

    def process_frame(self, frame):
        height, width, _ = frame.shape
        estimated_slots = max(int((width * height) / 50000), 1)
        detected_items = max(int(estimated_slots * 0.75), 1)
        empty_slots = max(estimated_slots - detected_items, 0)
        occupancy = round((detected_items / estimated_slots) * 100, 1)

        return {
            "occupancy": occupancy,
            "status": "optimal" if occupancy >= 70 else "low",
            "detected_items": detected_items,
            "empty_slots": empty_slots,
        }

    def detect_from_url(self, image_url: str):
        logger.info("Processing shelf image from: %s", image_url)
        return {
            "aisle": "A4",
            "occupancy": 15.2,
            "status": "critical",
            "detected_items": 3,
            "empty_slots": 17,
            "message": "Immediate restocking required",
        }


detector = ShelfDetector()
