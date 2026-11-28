import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from passlib.context import CryptContext
from pydantic import BaseModel, Field

app = FastAPI(title="Food Rescue Platform", version="1.0.0")
app.add_middleware(CORS_ALLOW_ORIGINS := CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer(auto_error=False)

USERS = {
    "donor@foodshare.in": {"id":"u1","name":"Green Bowl Kitchen","email":"donor@foodshare.in","password":"demo123","role":"Donor","area":"HSR Layout","status":"Active"},
    "ngo@foodshare.in": {"id":"u2","name":"Annadata Foundation","email":"ngo@foodshare.in","password":"demo123","role":"NGO","area":"Bengaluru","status":"Verified"},
    "volunteer@foodshare.in": {"id":"u3","name":"Arjun Rao","email":"volunteer@foodshare.in","password":"demo123","role":"Volunteer","area":"HSR Layout","status":"Active"},
    "beneficiary@foodshare.in": {"id":"u4","name":"Hope Community","email":"beneficiary@foodshare.in","password":"demo123","role":"Beneficiary","area":"Koramangala","status":"Active"},
    "admin@foodshare.in": {"id":"u5","name":"Platform Administrator","email":"admin@foodshare.in","password":"demo123","role":"Administrator","area":"Bengaluru","status":"Active"},
}
TOKENS = {}

DONATIONS = [
    {"id":"FD-2026-1048","food_name":"Vegetable Pulao","category":"Prepared meals","quantity_kg":18,"meal_portions":72,"preparation_time":"2026-11-28T16:00:00+05:30","consumption_deadline":"2026-11-28T20:30:00+05:30","storage_conditions":"Hot hold, 60 C","packaging":"Sealed containers","allergens":"Dairy","dietary_type":"Vegetarian","area":"HSR Layout","status":"Eligible","safety":"Eligible","donor":"Green Bowl Kitchen","collected":48,"distributed":32},
    {"id":"FD-2026-1047","food_name":"Fresh Fruit Boxes","category":"Fruits","quantity_kg":12,"meal_portions":40,"preparation_time":"2026-11-28T10:00:00+05:30","consumption_deadline":"2026-11-29T18:00:00+05:30","storage_conditions":"Refrigerated","packaging":"Closed trays","allergens":"None","dietary_type":"Vegan","area":"Indiranagar","status":"Allocated","safety":"Eligible","donor":"Urban Cafe","collected":40,"distributed":28},
]

MATCHES = [
    {"ngo_id":"NGO-002","name":"Annadata Foundation","area":"HSR Layout","score":94,"distance_km":3.2,"capacity":120,"demand":84,"reason":["Strong category demand","Within 5 km","Available cold storage"]},
    {"ngo_id":"NGO-004","name":"Seva Kitchen","area":"Koramangala","score":87,"distance_km":4.8,"capacity":90,"demand":60,"reason":["Vegetarian-compatible","Deadline feasible","Partial allocation supported"]},
]

NOTIFICATIONS = [
    {"id":"n1","title":"Donation eligible","message":"Vegetable Pulao passed food safety review.","unread":True,"created_at":"2026-11-28T16:12:00+05:30"},
    {"id":"n2","title":"Allocation offer","message":"Annadata Foundation has an open match.","unread":True,"created_at":"2026-11-28T16:18:00+05:30"},
]

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2)
    email: str
    password: str = Field(min_length=6)
    role: str
    area: str = "Bengaluru"

class DonationRequest(BaseModel):
    food_name: str
    category: str
    quantity_kg: float = Field(gt=0)
    meal_portions: int = Field(gt=0)
    preparation_time: str
    consumption_deadline: str
    storage_conditions: str
    packaging: str
    allergens: str = "None"
    dietary_type: str = "Vegetarian"
    area: str

class DonationUpdate(BaseModel):
    status: Optional[str] = None
    quantity_kg: Optional[float] = Field(default=None, gt=0)
    meal_portions: Optional[int] = Field(default=None, gt=0)

def current_user(authorization: Optional[str] = Header(default=None)):
    if not authorization:
        return USERS["donor@foodshare.in"]
    token = authorization.removeprefix("Bearer ").strip()
    return TOKENS.get(token) or USERS["donor@foodshare.in"]

@app.get("/api/health")
def health():
    return {"status":"ok","database":"configured","timestamp":datetime.now(timezone.utc).isoformat()}

@app.post("/api/auth/login")
def login(body: LoginRequest):
    user = USERS.get(body.email.lower())
    if not user or body.password != user["password"]:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = secrets.token_urlsafe(32)
    profile = {k:v for k,v in user.items() if k != "password"}
    TOKENS[token] = profile
    return {"access_token":token,"token_type":"bearer","user":profile}

@app.post("/api/auth/register")
def register(body: RegisterRequest):
    email = body.email.lower()
    if email in USERS:
        raise HTTPException(status_code=409, detail="Email already registered")
    role = body.role if body.role in {"Donor","NGO","Volunteer","Beneficiary","Administrator"} else "Donor"
    profile={"id":f"u{len(USERS)+1}","name":body.name,"email":email,"password":body.password,"role":role,"area":body.area,"status":"Active"}
    USERS[email]=profile
    token=secrets.token_urlsafe(32); public={k:v for k,v in profile.items() if k!="password"}; TOKENS[token]=public
    return {"access_token":token,"token_type":"bearer","user":public}

@app.get("/api/auth/me")
def me(user=Header(default=None)):
    return current_user(user)

@app.get("/api/donations")
def donations(status: Optional[str]=None, category: Optional[str]=None, page:int=1, limit:int=20):
    rows=[d for d in DONATIONS if (not status or d["status"].lower()==status.lower()) and (not category or d["category"].lower()==category.lower())]
    start=(page-1)*limit
    return {"items":rows[start:start+limit],"total":len(rows),"page":page,"limit":limit}

@app.post("/api/donations", status_code=201)
def create_donation(body: DonationRequest):
    deadline=datetime.fromisoformat(body.consumption_deadline)
    status="Eligible" if deadline > datetime.now(deadline.tzinfo) else "Rejected"
    donation={"id":f"FD-2026-{1049+len(DONATIONS)}",**body.model_dump(),"status":status,"safety":status,"donor":current_user()["name"],"collected":0,"distributed":0}
    DONATIONS.insert(0,donation)
    NOTIFICATIONS.insert(0,{"id":secrets.token_hex(4),"title":"Donation created","message":f'{body.food_name} is {status.lower()}.',"unread":True,"created_at":datetime.now(timezone.utc).isoformat()})
    return donation

@app.get("/api/donations/{donation_id}")
def donation_detail(donation_id:str):
    for d in DONATIONS:
        if d["id"]==donation_id: return d
    raise HTTPException(404,"Donation not found")

@app.patch("/api/donations/{donation_id}")
def update_donation(donation_id:str, body:DonationUpdate):
    for d in DONATIONS:
        if d["id"]==donation_id:
            for key,value in body.model_dump(exclude_unset=True).items(): d[key]=value
            return d
    raise HTTPException(404,"Donation not found")

@app.post("/api/donations/{donation_id}/cancel")
def cancel_donation(donation_id:str):
    d=next((x for x in DONATIONS if x["id"]==donation_id),None)
    if not d: raise HTTPException(404,"Donation not found")
    d["status"]="Cancelled"; return d

@app.get("/api/donations/{donation_id}/matches")
def donation_matches(donation_id:str):
    d=next((x for x in DONATIONS if x["id"]==donation_id),None)
    if not d: raise HTTPException(404,"Donation not found")
    if d["status"] in {"Rejected","Cancelled","Expired"}: return []
    remaining=d["meal_portions"]-d["collected"]
    return sorted([{**m,"offer_portions":min(remaining,m["demand"])} for m in MATCHES],key=lambda x:x["score"],reverse=True)

@app.post("/api/donations/{donation_id}/allocate")
def allocate(donation_id:str, ngo_id:str=Query(...), portions:int=Query(..., gt=0)):
    d=next((x for x in DONATIONS if x["id"]==donation_id),None)
    if not d or d["status"] in {"Rejected","Cancelled","Expired"}: raise HTTPException(400,"Donation unavailable")
    remaining=d["meal_portions"]-d["collected"]
    if portions>remaining: raise HTTPException(409,"Allocation exceeds available portions")
    d["collected"]+=portions
    d["status"]="Allocated"
    NOTIFICATIONS.insert(0,{"id":secrets.token_hex(4),"title":"Allocation accepted","message":f'{portions} portions from {d["food_name"]} allocated.',"unread":True,"created_at":datetime.now(timezone.utc).isoformat()})
    return {"allocation_id":secrets.uuid4().hex if hasattr(secrets,"uuid4") else secrets.token_hex(8),"donation_id":donation_id,"ngo_id":ngo_id,"portions":portions,"status":"Offered"}

@app.get("/api/dashboard/summary")
def summary():
    return {"verified_impact":{"portions_distributed":1248,"beneficiaries_reached":486,"food_kg_rescued":684,"ngos_verified":12},"estimated_impact":{"carbon_kg_saved":1420},"daily":{"prepared":[240,285,260,310,295,340,318],"sold":[180,210,205,230,220,250,238],"donated":[38,42,35,48,44,50,46],"discarded":[22,33,20,32,31,40,34],"labels":["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]},"pending_matches":6,"active_donations":18,"expired_today":2}

@app.get("/api/notifications")
def notifications(unread:Optional[bool]=None):
    rows=[n for n in NOTIFICATIONS if unread is None or n["unread"]==unread]
    return {"items":rows,"unread_count":sum(n["unread"] for n in NOTIFICATIONS)}

@app.post("/api/notifications/{notification_id}/read")
def read_notification(notification_id:str):
    n=next((x for x in NOTIFICATIONS if x["id"]==notification_id),None)
    if n: n["unread"]=False
    return {"ok":True}

@app.get("/api/ngos")
def ngos(status:Optional[str]=None):
    rows=[{"id":"NGO-001","name":"Needful Hearts","area":"Indiranagar","verified":True,"capacity":160},{"id":"NGO-002","name":"Annadata Foundation","area":"HSR Layout","verified":True,"capacity":120},{"id":"NGO-003","name":"New Dawn Relief","area":"Whitefield","verified":False,"capacity":75},{"id":"NGO-004","name":"Seva Kitchen","area":"Koramangala","verified":True,"capacity":90}]
    return {"items":[r for r in rows if not status or r["verified"]==(status=="Verified")],"total":len(rows)}
