from flask import Flask, jsonify, request
from flask_cors import CORS
import yfinance as yf
from openai import OpenAI
import os
from dotenv import load_dotenv

# Load environment variables from the parent directory's .env file
load_dotenv(dotenv_path="../.env")

app = Flask(__name__, static_url_path='', static_folder='.')
CORS(app)

# Initialize OpenAI client with Purdue GenAI configuration
purdue_api_key = os.getenv("Purdue_GenAI_API_Key")
client = OpenAI(
    api_key=purdue_api_key,
    base_url="https://aigw.itap.purdue.edu/v1"
)

# List of stocks to swipe through
STOCKS = [
    "AAPL", "TSLA", "NVDA", "SBUX", "LULU", 
    "NKE", "DIS", "MSFT", "AMZN", "META"
]

@app.route('/')
def serve_index():
    return app.send_static_file('index.html')

@app.route('/api/stocks')
def get_stocks():
    """Fetches high-level data for our curated list of stocks using yfinance."""
    stock_data = []
    
    # We will fetch data for all of them
    for symbol in STOCKS:
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info
            
            # Extract key "dating profile" metrics
            price = info.get('currentPrice') or info.get('regularMarketPrice') or 0.0
            pe_ratio = info.get('trailingPE', 'N/A')
            dividend_yield = info.get('dividendYield')
            sector = info.get('sector', 'Unknown')
            name = info.get('shortName', symbol)
            # Use logo URL from yfinance if available
            logo_url = info.get('logo_url', '') 
            
            # Format dividend yield
            if dividend_yield and dividend_yield != 'None':
                dividend_yield = f"{round(dividend_yield * 100, 2)}%"
            else:
                dividend_yield = "0%"
                
            # Format P/E 
            if isinstance(pe_ratio, (int, float)):
                pe_ratio = round(pe_ratio, 2)
            
            stock_data.append({
                "symbol": symbol,
                "name": name,
                "price": round(price, 2) if price else price,
                "pe_ratio": pe_ratio,
                "dividend_yield": dividend_yield,
                "sector": sector,
                "logo_url": logo_url
            })
        except Exception as e:
            print(f"Error fetching data for {symbol}: {e}")
            
    return jsonify({"stocks": stock_data})

@app.route('/api/generate_bio')
def generate_bio():
    """Uses LLM to generate a funny dating app bio for the stock."""
    symbol = request.args.get('symbol')
    name = request.args.get('name')
    sector = request.args.get('sector')
    
    if not symbol or not name:
        return jsonify({"error": "Symbol and name are required"}), 400
        
    try:
        prompt = f"""
        Write a funny, witty, short dating app bio (like Tinder) for the publicly traded company {name} (Ticker: {symbol}).
        They are in the {sector} sector. 
        Write it from the first-person perspective of the company trying to get someone to swipe right and invest in them.
        Make it relatable to a high schooler. Keep it under 2 sentences. Max 30 words.
        Example for Apple: "I make the blue bubbles happen. I'm expensive, but your friends will judge you if you don't pick me."
        Example for Tesla: "I can drive you crazy, but at least we'll do it on autopilot. Swipe right to go to Mars."
        Example for Starbucks: "I'm the reason you're always broke, but you still keep coming back for me every morning."
        """
        
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": "You are a witty copywriter writing Tinder bios for publicly traded companies."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=60,
            temperature=0.8
        )
        
        bio = response.choices[0].message.content.strip()
        # Clean up quotes if the LLM adds them
        if bio.startswith('"') and bio.endswith('"'):
            bio = bio[1:-1]
            
        return jsonify({"bio": bio})
        
    except Exception as e:
        print(f"Error generating bio for {symbol}: {e}")
        return jsonify({
            "bio": f"I'm too mysterious to have a bio right now."
        })

if __name__ == '__main__':
    # Run the Flask app on port 5001 to avoid conflicts
    print("Starting StockSwipe server on http://localhost:5001")
    app.run(debug=True, port=5001)
