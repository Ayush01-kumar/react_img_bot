import { useState } from 'react';

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState(null);
  const [error, setError] = useState('');

  const generateImage = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setError('');
    
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(null);

    try {
      const response = await fetch(
        "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
        {
          headers: { 
            "Authorization": `Bearer ${import.meta.env.VITE_HF_TOKEN}`,
            "Content-Type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({ inputs: prompt }),
        }
      );

      if (!response.ok) {
        let errorMessage = 'Failed to generate image from Hugging Face';
        try {
          // Attempt to parse JSON error message from Hugging Face
          const errorData = await response.json();
          if (errorData.error) {
            // Check if model is loading
            if (errorData.error.includes("is currently loading")) {
              errorMessage = `Model is warming up. Please wait ~${Math.ceil(errorData.estimated_time || 30)} seconds and try again.`;
            } else {
              errorMessage = errorData.error;
            }
          }
        } catch {
          // Default error message
          if(response.status === 401) errorMessage = "Unauthorized: Check your HF token in .env";
        }
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      setImageUrl(objectUrl);
      
    } catch (err) {
      console.error("Fetch error details:", err);
      // Determine if error is a Type Error (Network/CORS) or thrown Error
      if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
        setError('Network Error: Failed to connect to Hugging Face. Ensure your API token is loaded correctly and you have internet connection.');
      } else {
        setError(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <h1>Imagine.ai</h1>
      <p className="subtitle">Bring your ideas to life with text-to-image generation</p>
      
      <form onSubmit={generateImage} className="input-section">
        <input 
          type="text" 
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="A futuristic city with flying cars at sunset..."
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !prompt.trim()}>
          {isLoading ? 'Generating...' : 'Generate Art'}
        </button>
      </form>

      {error && <div className="error-message">{error}</div>}

      <div className={`image-display ${imageUrl ? 'has-image' : ''}`}>
        {isLoading ? (
          <div className="loader-container">
            <div className="loader"></div>
            <p style={{marginTop: '1.5rem', color: '#94a3b8', fontWeight: 500}}>Dreaming up your image...</p>
          </div>
        ) : imageUrl ? (
          <img src={imageUrl} alt={prompt} className="generated-image" />
        ) : (
          <div className="placeholder-text">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span>Your creation will appear here</span>
          </div>
        )}
      </div>
    </div>
  );
}
