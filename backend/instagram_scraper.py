import os
import instaloader
from pydantic import BaseModel
from typing import Optional, Dict

class InstagramScraper:
    def __init__(self):
        # We initialize it so we can re-use the session
        self.L = instaloader.Instaloader(
            save_metadata=False,
            compress_json=False,
            download_comments=False,
            download_geotags=False,
            download_video_thumbnails=False
        )
        self.is_logged_in = False
        self.session_file = "session-insta"

        # Try to load existing session if it exists
        if os.path.exists(self.session_file):
            try:
                # We need the username to load the session, but it might not be known here.
                # So we wait until login logic to load it or we can just try to iterate over saved sessions
                pass
            except Exception:
                pass

    def login(self, username, password):
        try:
            self.L.context.login(username, password)
            self.L.save_session_to_file(self.session_file)
            self.is_logged_in = True
            return {"status": "success", "message": f"Successfully logged in as {username}"}
        except instaloader.exceptions.BadCredentialsException:
            return {"status": "error", "message": "Incorrect password. Please try again."}
        except instaloader.exceptions.TwoFactorAuthRequiredException:
            return {"status": "error", "message": "Two-factor authentication is required. This tool currently doesn't support 2FA directly via API yet."}
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def check_auth(self):
        return {"logged_in": self.is_logged_in}

    def get_profile_info(self, username: str) -> Dict:
        try:
            profile = instaloader.Profile.from_username(self.L.context, username)
            return {
                "status": "success",
                "data": {
                    "username": profile.username,
                    "full_name": profile.full_name,
                    "biography": profile.biography,
                    "followers": profile.followers,
                    "followees": profile.followees,
                    "profile_pic_url": profile.profile_pic_url,
                    "is_private": profile.is_private,
                    "is_verified": profile.is_verified,
                    "is_business_account": profile.is_business_account,
                    "mediacount": profile.mediacount,
                    "external_url": profile.external_url,
                }
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def get_user_stories(self, username: str) -> Dict:
        if not self.is_logged_in:
            return {"status": "error", "message": "You must be logged in to view stories."}
        try:
            profile = instaloader.Profile.from_username(self.L.context, username)
            stories = []
            
            # This returns generator of Story objects
            # To get specific user stories, we filter the user's stories from the whole list
            # A more direct way is to get the user's ID and fetch node
            user_id = profile.userid
            
            for story in self.L.get_stories():
                if story.owner_profile.userid == user_id:
                    for item in story.get_items():
                        stories.append({
                            "id": item.shortcode,
                            "is_video": item.is_video,
                            "url": item.video_url if item.is_video else item.url,
                            "date": str(item.date_utc),
                            "expiring_at": str(item.expiring_utc) if hasattr(item, 'expiring_utc') else None
                        })
            
            if not stories:
                 return {"status": "success", "message": "No active stories found for this user.", "data": []}

            return {"status": "success", "data": stories}
        except Exception as e:
            return {"status": "error", "message": str(e)}

    def get_post_media(self, url: str) -> Dict:
        try:
            # Extract shortcode from URL
            # Example URLs: https://www.instagram.com/p/CRabcd1234/ or /reel/CRabcd1234/
            import re
            match = re.search(r'(p|reel|tv)/([^/?#&]+)', url)
            if not match:
                return {"status": "error", "message": "Invalid Instagram URL format."}
            
            shortcode = match.group(2)
            post = instaloader.Post.from_shortcode(self.L.context, shortcode)
            
            media_items = []
            if post.typename == 'GraphSidecar':
                for node in post.get_sidecar_nodes():
                    media_items.append({
                        "is_video": node.is_video,
                        "url": node.video_url if node.is_video else node.display_url
                    })
            else:
                media_items.append({
                    "is_video": post.is_video,
                    "url": post.video_url if post.is_video else post.url
                })
                
            return {
                "status": "success",
                "data": {
                    "shortcode": shortcode,
                    "caption": post.caption,
                    "owner": post.owner_username,
                    "media": media_items,
                    "likes": post.likes,
                    "comments": post.comments
                }
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}

scraper = InstagramScraper()
