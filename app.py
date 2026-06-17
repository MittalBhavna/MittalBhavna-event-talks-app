import time
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
feed_cache = {
    "data": None,
    "timestamp": 0
}
CACHE_DURATION_SECONDS = 300  # 5 minutes

def parse_entry_updates(entry):
    """Parses a single feed entry which may contain multiple release note updates."""
    date = entry.get('title', 'Unknown Date')
    link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
    updated = entry.get('updated', '')
    
    content_html = ""
    if 'content' in entry and len(entry.content) > 0:
        content_html = entry.content[0].value
    elif 'summary' in entry:
        content_html = entry.summary
        
    if not content_html:
        return []
        
    soup = BeautifulSoup(content_html, 'html.parser')
    h3_elements = soup.find_all('h3')
    
    # If no h3 headers, treat the entire body as a single general update
    if not h3_elements:
        text_content = soup.get_text().strip()
        # Clean up text white spaces
        text_content = " ".join(text_content.split())
        return [{
            "id": entry.get('id', f"{date}-general"),
            "date": date,
            "link": link,
            "updated_raw": updated,
            "type": "Update",
            "html": content_html,
            "text": text_content
        }]
        
    updates = []
    for idx, h3 in enumerate(h3_elements):
        update_type = h3.get_text().strip()
        
        # Traverse siblings until the next h3 to get the content for this specific update
        sibling_html = []
        sibling_text = []
        curr = h3.next_sibling
        
        while curr and curr.name != 'h3':
            if curr.name is not None:
                sibling_html.append(str(curr))
                sibling_text.append(curr.get_text().strip())
            elif isinstance(curr, str) and curr.strip():
                sibling_html.append(curr)
                sibling_text.append(curr.strip())
            curr = curr.next_sibling
            
        html_content = "".join(sibling_html).strip()
        text_content = " ".join(sibling_text).strip()
        # Normalize spaces
        text_content = " ".join(text_content.split())
        
        updates.append({
            "id": f"{entry.get('id', date)}-{idx}",
            "date": date,
            "link": link,
            "updated_raw": updated,
            "type": update_type,
            "html": html_content,
            "text": text_content
        })
        
    return updates

def get_release_notes(force_refresh=False):
    """Fetches feed and returns parsed release notes. Caches results."""
    now = time.time()
    if not force_refresh and feed_cache["data"] is not None and (now - feed_cache["timestamp"] < CACHE_DURATION_SECONDS):
        return feed_cache["data"], "cached"
        
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse XML feed content
        feed = feedparser.parse(response.content)
        
        all_updates = []
        for entry in feed.entries:
            all_updates.extend(parse_entry_updates(entry))
            
        # Update cache
        feed_cache["data"] = all_updates
        feed_cache["timestamp"] = now
        return all_updates, "fetched"
    except Exception as e:
        # Fallback to cache if request fails and we have data
        if feed_cache["data"] is not None:
            return feed_cache["data"], f"fallback-error: {str(e)}"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def api_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        updates, status = get_release_notes(force_refresh=force_refresh)
        return jsonify({
            "status": "success",
            "source": status,
            "timestamp": feed_cache["timestamp"],
            "count": len(updates),
            "updates": updates
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
