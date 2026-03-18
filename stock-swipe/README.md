# StockSwipe 🚀

StockSwipe is a gamified, Tinder-style web application designed to teach high school students about the stock market. Instead of looking at complex charts, users are presented with a sleek card-based interface where they can "swipe right" to invest in companies or "swipe left" to pass.

## Features
- **Swipe-to-Invest UX:** Fluid, gesture-based swiping mechanics (Right for Buy, Left for Pass).
- **Match Portfolio:** Keeps track of the stocks you've swiped right on for your virtual portfolio.
- **Dynamic AI Bios:** Uses the Purdue GenAI API (leveraging OpenAI's `gpt-4o`) to dynamically generate witty, relatable dating-app bios for each company. For example, Apple's bio might be: *"I make the blue bubbles happen. I'm expensive, but your friends will judge you if you don't pick me."*
- **Live Market Data:** Powered by Python's `yfinance` library to seamlessly pull live metrics (Price, P/E Ratio, Dividend Yield, Sector) absolutely free.

## Tech Stack
- **Frontend:** HTML, CSS (Glassmorphism & modern UI), Vanilla JavaScript (Custom touch/drag physics)
- **Backend:** Python, Flask
- **Data APIs:** `yfinance` (Stock Data), `openai` (Purdue API Gateway for LLM)

## Setup & Running Locally

1. **Install Dependencies:**
   Make sure you have Python 3 installed. Navigate to the `stock-swipe` directory and run:
   ```bash
   pip install -r requirements.txt
   ```

2. **Environment Variables:**
   The backend expects a `.env` file located in the parent directory (`../.env`) containing your API key:
   ```env
   Purdue_GenAI_API_Key=your_api_key_here
   ```

3. **Start the Server:**
   Run the Flask server:
   ```bash
   python3 server.py
   ```
   The backend and frontend will be served at `http://localhost:5001`.

4. **Play:**
   Open your browser and navigate to the local server address to start swiping!
