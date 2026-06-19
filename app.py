import os
import re
import html
import json
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
cache = {
    "data": None,
    "expires_at": None
}
CACHE_DURATION_MINUTES = 5

def clean_html_to_text(html_text):
    # Strip HTML tags
    text = re.sub(r'<[^>]+>', ' ', html_text)
    # Replace multiple spaces/newlines with single space
    text = re.sub(r'\s+', ' ', text)
    # Decode HTML entities
    text = html.unescape(text)
    return text.strip()

def parse_feed_live():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    )
    
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
    except Exception as e:
        print(f"Error fetching feed: {e}")
        raise RuntimeError(f"Failed to fetch feed from Google: {str(e)}")

    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        print(f"Error parsing XML: {e}")
        raise ValueError(f"Failed to parse XML feed: {str(e)}")

    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    all_updates = []
    
    entries = root.findall('atom:entry', ns)
    
    for idx, entry in enumerate(entries):
        title_elem = entry.find('atom:title', ns)
        date_str = title_elem.text if title_elem is not None else "Unknown Date"
        
        # Link extraction
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        link = link_elem.attrib['href'] if link_elem is not None else ""
        if not link:
            link_elem = entry.find("atom:link", ns)
            link = link_elem.attrib['href'] if link_elem is not None else ""
            
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ""
        
        # Split content_html by h3 to isolate individual updates within the entry
        chunks = re.split(r'<h3>(.*?)</h3>', content_html)
        
        # Check for text preceding the first <h3> (usually empty)
        first_chunk = chunks[0].strip()
        if first_chunk:
            text_content = clean_html_to_text(first_chunk)
            all_updates.append({
                "id": f"{idx}_0",
                "date": date_str,
                "type": "General",
                "html_content": first_chunk,
                "text_content": text_content,
                "link": link
            })
            
        sub_idx = 1
        for i in range(1, len(chunks), 2):
            if i + 1 < len(chunks):
                note_type = chunks[i].strip()
                note_html = chunks[i+1].strip()
                text_content = clean_html_to_text(note_html)
                all_updates.append({
                    "id": f"{idx}_{sub_idx}",
                    "date": date_str,
                    "type": note_type,
                    "html_content": note_html,
                    "text_content": text_content,
                    "link": link
                })
                sub_idx += 1
                
    return all_updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = datetime.now()
    
    # Return from cache if valid and not forced refresh
    if not force_refresh and cache["data"] is not None and cache["expires_at"] > now:
        return jsonify({
            "status": "success",
            "source": "cache",
            "expires_in_seconds": int((cache["expires_at"] - now).total_seconds()),
            "data": cache["data"]
        })
        
    try:
        updates = parse_feed_live()
        # Update cache
        cache["data"] = updates
        cache["expires_at"] = now + timedelta(minutes=CACHE_DURATION_MINUTES)
        
        return jsonify({
            "status": "success",
            "source": "live",
            "expires_in_seconds": CACHE_DURATION_MINUTES * 60,
            "data": updates
        })
    except Exception as e:
        # Fallback to cache if available, even if expired, on connection failure
        if cache["data"] is not None:
            return jsonify({
                "status": "warning",
                "source": "expired_cache_fallback",
                "error": str(e),
                "data": cache["data"]
            })
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == '__main__':
    # Run the application
    app.run(host='127.0.0.1', port=5000, debug=True)
