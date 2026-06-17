# BigQuery Release Notes Explorer 🚀

An interactive, premium web dashboard that parses, searches, filters, and shares release updates for Google Cloud BigQuery.

Built with a **Python Flask** backend and a custom, responsive, slate-dark **HTML5 / CSS3 / JavaScript** frontend.

---

## ✨ Features

- **Granular Updates Parsing**: Splices daily release note feeds (where Google groups multiple updates under one day) into individual, readable blocks.
- **Type-Specific Badging**: Visual categorization of release updates (Features, Issues, Announcements, Deprecated) with color-coded badges.
- **Dynamic Search & Filtering**: Instant, client-side keyword searching and category chip filtering.
- **Interactive Tweet Builder**: Click any update card to select it, or click the Tweet button to open a custom draft modal.
- **Twitter Character Counter**: Features an SVG progress ring counter tracking the 280-character limit (showing warnings/danger colors).
- **Smart Truncation**: Automatically calculates remaining space and truncates descriptions so the final tweet intent stays under 280 characters.
- **Optimized Caching**: Stores feed results in a 5-minute memory cache to minimize server requests. Click **Refresh** to force-refresh.

---

## 🛠️ Technology Stack

- **Backend**: Python, Flask, Feedparser, BeautifulSoup4, Requests
- **Frontend**: Plain Vanilla HTML5, CSS3, ES6+ JavaScript, FontAwesome Icons
- **Design System**: Space-themed custom CSS variables, glassmorphism panels, and glowing focus borders.

---

## 🚀 Getting Started

### Prerequisites
- Python 3.8 or higher
- Git

### Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/MittalBhavna/MittalBhavna-event-talks-app.git
   cd MittalBhavna-event-talks-app
   ```

2. **Create and activate a virtual environment**:
   ```powershell
   # On Windows (PowerShell)
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   
   # On macOS/Linux
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the application**:
   ```bash
   python app.py
   ```

5. **Open in browser**:
   Navigate to [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## 📂 Project Structure

```text
├── static/
│   ├── app.js         # Frontend controllers, search logic & tweet composers
│   └── style.css      # Space-dark themed stylesheets & layout transitions
├── templates/
│   └── index.html     # Semantic dashboard structure & modals
├── app.py             # Flask server & BeautifulSoup RSS feed parser
├── requirements.txt   # Python package dependencies
├── .gitignore         # Ignores venv, cache files, and logs
└── README.md          # Project documentation
```

---

## 📄 License
This project is open-source and available under the MIT License.
