from langchain_google_genai import ChatGoogleGenerativeAI
from app.core.config import settings

def test_model(model_name):
    print(f"Testing {model_name}...")
    try:
        llm = ChatGoogleGenerativeAI(
            google_api_key=settings.GOOGLE_API_KEY,
            model=model_name,
            max_retries=0
        )
        print("Success:", llm.invoke("hi").content)
    except Exception as e:
        print("Failed:", str(e)[:100])

if __name__ == "__main__":
    test_model("gemini-2.0-flash")

