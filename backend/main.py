from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
import os
import uvicorn
from contextlib import asynccontextmanager

from instagram_scraper import scraper

class LoginRequest(BaseModel):
    username: str
    password: str

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Try to load existing session if pre-saved
    session_file = scraper.session_file
    if os.path.exists(session_file):
        try:
            # You can only load a session if you know the username it belongs to.
            # In a real app we'd save a reference to the username, but since this is for personal use,
            # we'll expect the user to just log in once from the web UI to re-establish memory state
            # and next time they can log in again, or we can parse the session file name if we saved it as 'username-session'
            pass
        except Exception:
            pass
    yield

app = FastAPI(
    title="InstaTool Premium API",
    description="Advanced API for downloading Instagram Profile info, Stories, and Media Posts.",
    version="1.0.0",
    lifespan=lifespan
)

@app.post("/api/login")
def login(request: LoginRequest):
    result = scraper.login(request.username, request.password)
    if result["status"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/auth/status")
def auth_status():
    return scraper.check_auth()

@app.get("/api/profile/{username}")
def get_profile(username: str):
    result = scraper.get_profile_info(username)
    if result["status"] == "error":
         raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/stories/{username}")
def get_stories(username: str):
    result = scraper.get_user_stories(username)
    if result["status"] == "error":
         raise HTTPException(status_code=400, detail=result["message"])
    return result

@app.get("/api/download")
def download_media(url: str):
    result = scraper.get_post_media(url)
    if result["status"] == "error":
         raise HTTPException(status_code=400, detail=result["message"])
    return result

# Serve Frontend
current_dir = os.path.dirname(os.path.abspath(__file__))
frontend_dir = os.path.join(os.path.dirname(current_dir), "frontend")

app.mount("/static", StaticFiles(directory=frontend_dir), name="static")

@app.get("/", response_class=HTMLResponse)
def read_root():
    # Read the index.html from frontend path
    index_path = os.path.join(frontend_dir, "index.html")
    with open(index_path, "r", encoding="utf-8") as f:
        html_content = f.read()
    return html_content

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
