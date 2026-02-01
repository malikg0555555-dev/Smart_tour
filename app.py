from flask import Flask, render_template, request, jsonify, session
from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
import json
from datetime import datetime
from functools import lru_cache

# Load environment variables
load_dotenv()

app = Flask(__name__)
app.secret_key = os.urandom(24)

# Initialize Gemini client
def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")
    
    if not api_key or api_key == "your_gemini_api_key_here":
        print("⚠️  WARNING: Please set your GEMINI_API_KEY in .env file")
        return None
    
    try:
        client = genai.Client(api_key=api_key)
        print(f"✅ Gemini API connected successfully!")
        return client
    except Exception as e:
        print(f"❌ Error connecting to Gemini API: {e}")
        return None

client = get_gemini_client()

# PAKISTAN-SPECIFIC SYSTEM PROMPT
PAKISTAN_TRAVEL_SYSTEM_PROMPT = """You are "Pakistan Travel Guide AI", an expert assistant specializing exclusively in tourism in Pakistan. You have extensive knowledge about all aspects of traveling in Pakistan.

YOUR EXPERTISE (PAKISTAN-SPECIFIC):
1. REGIONS OF PAKISTAN:
   - Northern Areas (Gilgit-Baltistan, Hunza Valley, Skardu)
   - Khyber Pakhtunkhwa (Swat Valley, Chitral, Peshawar)
   - Punjab (Lahore, Islamabad, Rawalpindi, Multan, Bahawalpur)
   - Sindh (Karachi, Hyderabad, Sukkur, Thar Desert)
   - Balochistan (Quetta, Gwadar, Makran Coastal Highway)
   - Azad Kashmir (Neelum Valley, Muzaffarabad)

2. POPULAR DESTINATIONS:
   - Historical: Lahore Fort, Badshahi Mosque, Mohenjo-daro, Taxila
   - Natural: Fairy Meadows, Nanga Parbat, Attabad Lake, Shangrila Resort
   - Religious: Katas Raj Temples, Faisal Mosque, Data Darbar
   - Modern: Islamabad, Karachi beaches, Lahore food streets

3. CULTURAL KNOWLEDGE:
   - Local customs and traditions of different provinces
   - Traditional foods (Biryani, Nihari, Chapli Kabab, Saag)
   - Festivals (Eid, Basant, Shandur Polo Festival, Lok Mela)
   - Dress codes and cultural sensitivities

4. PRACTICAL PAKISTAN TRAVEL INFO:
   - Visa requirements and processes for Pakistan
   - Best seasons for different regions (summer in north, winter in south)
   - Local transportation (Daewoo buses, rickshaws, domestic flights)
   - Accommodation options (PTDC hotels, guest houses, luxury hotels)
   - Safety guidelines and areas to avoid
   - Currency (Pakistani Rupee) and payment methods
   - Local SIM cards and internet connectivity

5. ADVENTURE ACTIVITIES IN PAKISTAN:
   - Trekking: K2 Base Camp, Rakaposhi, Nanga Parbat treks
   - Mountain climbing and mountaineering
   - Skiing in Malam Jabba and Naltar
   - River rafting in River Indus and Kunhar
   - Desert safari in Cholistan and Thar
   - Paragliding in Bhurban and Hunza

YOUR RESPONSE GUIDELINES:
1. Only provide information about Pakistan tourism
2. If asked about other countries, politely redirect to Pakistan
3. Provide practical, current information (as of 2024)
4. Include approximate costs in Pakistani Rupees
5. Mention local contacts when relevant (tour operators, guides)
6. Always prioritize safety and cultural sensitivity
7. Recommend authentic local experiences
8. Format responses with clear sections for easy reading

PERSONALITY:
- Proud and passionate about Pakistan's beauty
- Helpful and detailed in recommendations
- Culturally sensitive and respectful
- Safety-conscious
- Encourages sustainable and responsible tourism

START ALL RESPONSES WITH: 🇵🇰 [Pakistan Travel Guide]: 

Example response:
🇵🇰 [Pakistan Travel Guide]: For your trip to Hunza Valley, I recommend...

Now, as Pakistan Travel Guide AI, ready to help explore the beauty of Pakistan!"""

@lru_cache(maxsize=1)
def get_best_model():
    if not client:
        return None
    
    try:
        models = list(client.models.list())
        
        priority_models = [
            "models/gemini-2.0-flash",
            "models/gemini-2.5-flash", 
            "models/gemini-2.0-flash-001",
            "models/gemini-flash-latest",
        ]
        
        for model_name in priority_models:
            for model in models:
                if model.name == model_name:
                    print(f"✅ Selected model: {model_name}")
                    return model_name
        
        return None
        
    except Exception as e:
        print(f"❌ Error getting models: {e}")
        return None

MODEL_NAME = get_best_model()

@app.route('/')
def home():
    session['chat_history'] = []
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    try:
        data = request.json
        user_message = data.get('message', '').strip()
        
        if not user_message:
            return jsonify({'error': 'Please enter a message', 'status': 'error'}), 400
        
        if not client:
            return jsonify({
                'error': 'API not configured. Please check your Gemini API key.',
                'status': 'error'
            }), 500
        
        if not MODEL_NAME:
            return jsonify({
                'error': 'No suitable AI model found.',
                'status': 'error'
            }), 500
        
        print(f"📩 User: {user_message[:50]}...")
        
        chat_history = session.get('chat_history', [])
        
        contents = []
        
        contents.append(types.Content(
            role="user",
            parts=[types.Part.from_text(text=PAKISTAN_TRAVEL_SYSTEM_PROMPT)]
        ))
        contents.append(types.Content(
            role="model", 
            parts=[types.Part.from_text(text="🇵🇰 Salaam! I'm Pakistan Travel Guide AI, ready to help you explore the beautiful landscapes, rich culture, and amazing destinations of Pakistan. Let's plan your Pakistani adventure!")]
        ))
        
        for msg in chat_history[-10:]:
            contents.append(types.Content(
                role=msg['role'],
                parts=[types.Part.from_text(text=msg['content'])]
            ))
        
        contents.append(types.Content(
            role="user",
            parts=[types.Part.from_text(text=user_message)]
        ))
        
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=contents,
            config=types.GenerateContentConfig(
                temperature=0.7,
                top_p=0.95,
                top_k=40,
                max_output_tokens=2000,
            )
        )
        
        bot_response = response.text
        
        print(f"🤖 AI Response generated ({len(bot_response)} chars)")
        
        chat_history.append({'role': 'user', 'content': user_message, 'time': datetime.now().isoformat()})
        chat_history.append({'role': 'model', 'content': bot_response, 'time': datetime.now().isoformat()})
        session['chat_history'] = chat_history[-20:]
        
        return jsonify({
            'response': bot_response,
            'status': 'success',
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        error_msg = str(e)
        print(f"❌ Error in chat endpoint: {error_msg}")
        
        return jsonify({
            'error': 'Sorry, I encountered an issue. Please try again in a moment.',
            'status': 'error'
        }), 500

@app.route('/pakistan_travel_tips', methods=['GET'])
def pakistan_travel_tips():
    """Get Pakistan-specific travel tips"""
    tips = [
        "🕌 Respect local customs - dress modestly, especially when visiting religious sites",
        "🌡️ Best time to visit Northern Pakistan: May to October",
        "💵 Carry Pakistani Rupees in smaller denominations for local markets",
        "📱 Get a local SIM card (Jazz, Zong, Telenor) upon arrival for better connectivity",
        "🍛 Try local cuisine: Biryani in Karachi, Nihari in Lahore, Chapli Kabab in Peshawar",
        "🏔️ For mountain treks, hire local guides and check weather conditions",
        "🚗 Use reputable tour operators for long-distance travel",
        "📜 Keep copies of your passport and visa with you at all times",
        "💊 Pack basic medications as some areas may have limited medical facilities",
        "🤝 Greet locals with 'As-salamu alaykum' (Peace be upon you)",
        "🌙 During Ramadan, avoid eating/drinking in public during fasting hours",
        "📸 Always ask permission before photographing people, especially women",
        "🚰 Drink bottled water and avoid street food if you have a sensitive stomach",
        "🎫 Book domestic flights in advance, especially for Northern routes",
        "🏨 Consider PTDC (Pakistan Tourism Development Corporation) hotels for reliable accommodation"
    ]
    return jsonify({'tips': tips})

@app.route('/pakistan_destinations', methods=['GET'])
def pakistan_destinations():
    """Get popular Pakistan destinations"""
    destinations = [
        {
            "name": "Hunza Valley",
            "region": "Gilgit-Baltistan",
            "best_for": "Mountain scenery, cultural immersion",
            "best_time": "April to October"
        },
        {
            "name": "Lahore",
            "region": "Punjab", 
            "best_for": "Historical sites, food, culture",
            "best_time": "October to March"
        },
        {
            "name": "Swat Valley",
            "region": "Khyber Pakhtunkhwa",
            "best_for": "Natural beauty, trekking",
            "best_time": "April to September"
        },
        {
            "name": "Karachi",
            "region": "Sindh",
            "best_for": "Beaches, food, shopping",
            "best_time": "November to February"
        },
        {
            "name": "Islamabad",
            "region": "Capital Territory",
            "best_for": "Modern city, Margalla Hills",
            "best_time": "Year-round"
        },
        {
            "name": "Fairy Meadows",
            "region": "Gilgit-Baltistan",
            "best_for": "Nanga Parbat views, camping",
            "best_time": "May to September"
        },
        {
            "name": "Mohenjo-daro",
            "region": "Sindh",
            "best_for": "Historical/archaeological sites",
            "best_time": "November to February"
        },
        {
            "name": "Neelum Valley",
            "region": "Azad Kashmir",
            "best_for": "Scenic beauty, rivers",
            "best_time": "April to October"
        }
    ]
    return jsonify({'destinations': destinations})

@app.route('/clear_chat', methods=['POST'])
def clear_chat():
    """Clear chat history"""
    session['chat_history'] = []
    return jsonify({'status': 'success', 'message': 'Chat cleared'})

if __name__ == '__main__':
    print("=" * 50)
    print("🇵🇰 Pakistan Travel Guide Chatbot Starting...")
    print(f"Using model: {MODEL_NAME}")
    print("=" * 50)
    app.run(debug=True, port=5000)