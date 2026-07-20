from __future__ import annotations
import asyncio
from collections import deque
from math import atan2, degrees, hypot
from threading import Lock
from time import monotonic
import cv2
import mediapipe as mp
import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(prefix="/behavior-analysis", tags=["Behavior Detection"])

class PoseTracker:
    def __init__(self) -> None:
        self.pose = mp.solutions.pose.Pose(model_complexity=1, min_detection_confidence=.5, min_tracking_confidence=.5)
        self.lock = Lock(); self.previous = None; self.previous_time = None; self.movements = deque(maxlen=30); self.sways = deque(maxlen=30)

    def analyze(self, frame: np.ndarray) -> dict:
        with self.lock:
            h, w = frame.shape[:2]; now = monotonic(); output = self.pose.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            if not output.pose_landmarks:
                self.previous = None; self.previous_time = now
                return {"detected": False, "people": [], "frame": {"width": w, "height": h}, "mode": "MediaPipe single-person"}
            pts = [(lm.x*w, lm.y*h, lm.visibility) for lm in output.pose_landmarks.landmark]
            visible = [(x,y) for x,y,v in pts if v > .45]; xs, ys = zip(*visible)
            x1,y1,x2,y2 = max(0,min(xs)),max(0,min(ys)),min(w,max(xs)),min(h,max(ys)); body_h=max(y2-y1,1)
            hip=((pts[23][0]+pts[24][0])/2,(pts[23][1]+pts[24][1])/2); shoulder=((pts[11][0]+pts[12][0])/2,(pts[11][1]+pts[12][1])/2); ankle=((pts[27][0]+pts[28][0])/2,(pts[27][1]+pts[28][1])/2)
            dt=max(now-(self.previous_time or now),.05); speed=_dist(hip,self.previous)/body_h/dt if self.previous else 0.0
            if self.previous: self.movements.append(speed); self.sways.append(abs(hip[0]-self.previous[0])/body_h)
            self.previous,self.previous_time=hip,now
            torso_angle=abs(degrees(atan2(hip[1]-shoulder[1],hip[0]-shoulder[0]))-90)
            step=_dist((pts[27][0],pts[27][1]),(pts[28][0],pts[28][1]))/body_h
            arm=(_dist((pts[15][0],pts[15][1]),(pts[11][0],pts[11][1]))+_dist((pts[16][0],pts[16][1]),(pts[12][0],pts[12][1])))/(2*body_h)
            balance=max(0,100-abs(hip[0]-ankle[0])/body_h*180); stability=max(0,100-(float(np.std(self.movements)) if len(self.movements)>2 else 0)*120)
            falling=torso_angle>52 and hip[1]/h>.48; sitting=abs(pts[25][1]-pts[23][1])/body_h<.2; running=speed>.55
            behavior="Falling" if falling else "Running" if running else "Sitting" if sitting else "Normal"
            metrics={"walking_speed":round(speed,3),"body_sway":round(float(np.mean(self.sways))*100 if self.sways else 0,2),"balance_score":round(balance,1),"step_length":round(step,3),"arm_swing":round(arm,3),"movement_stability":round(stability,1),"fall_detected":falling,"running_detected":running,"posture":"Sitting" if sitting else "Standing"}
            landmarks=[{"x":round(x,1),"y":round(y,1),"visibility":round(v,2)} for x,y,v in pts]
            person={"tracking_id":"POSE-001","confidence":round(float(np.mean([v for _,_,v in pts])),2),"behavior":behavior,"risk_level":"critical" if falling else "medium" if running else "low","box":{"x1":round(x1),"y1":round(y1),"x2":round(x2),"y2":round(y2)},"landmarks":landmarks,"metrics":metrics}
            return {"detected":True,"people":[person],"frame":{"width":w,"height":h},"mode":"MediaPipe single-person"}

def _dist(a,b): return hypot(a[0]-b[0],a[1]-b[1]) if b else 0.0
TRACKER=PoseTracker()

@router.post("/frame")
async def analyze_behavior_frame(file: UploadFile=File(...)) -> dict:
    frame=cv2.imdecode(np.frombuffer(await file.read(),np.uint8),cv2.IMREAD_COLOR)
    if frame is None: raise HTTPException(status_code=422,detail="Invalid camera frame")
    return await asyncio.to_thread(TRACKER.analyze,frame)
