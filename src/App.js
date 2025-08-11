import React, { useState, useEffect } from 'react';
import { PlayCircle, Loader } from 'lucide-react';

// This is the main App component for our text-to-speech application.
const App = () => {
  // State variables to manage the application's UI and data.
  const [text, setText] = useState(''); // Stores the text input by the user.
  const [selectedVoice, setSelectedVoice] = useState('Kore'); // Stores the user's voice selection.
  const [audioUrl, setAudioUrl] = useState(null); // Stores the URL of the generated audio file.
  const [isLoading, setIsLoading] = useState(false); // Tracks whether the API call is in progress.
  const [error, setError] = useState(null); // Stores any error messages.

  // Define the available voices and their descriptions.
  const voices = [
    { name: 'Kore', description: 'Firm' },
    { name: 'Puck', description: 'Upbeat' },
    { name: 'Charon', description: 'Informative' },
    { name: 'Zephyr', description: 'Bright' },
    { name: 'Fenrir', description: 'Excitable' },
    { name: 'Leda', description: 'Youthful' },
    { name: 'Orus', description: 'Firm' },
    { name: 'Aoede', description: 'Breezy' },
    { name: 'Callirrhoe', description: 'Easy-going' },
    { name: 'Autonoe', description: 'Bright' },
    { name: 'Enceladus', description: 'Breathy' },
    { name: 'Iapetus', description: 'Clear' },
    { name: 'Umbriel', description: 'Easy-going' },
    { name: 'Algieba', description: 'Smooth' },
    { name: 'Despina', description: 'Smooth' },
    { name: 'Erinome', description: 'Clear' },
    { name: 'Algenib', description: 'Gravelly' },
    { name: 'Rasalgethi', description: 'Informative' },
    { name: 'Laomedeia', description: 'Upbeat' },
    { name: 'Achernar', description: 'Soft' },
    { name: 'Alnilam', description: 'Firm' },
    { name: 'Schedar', description: 'Even' },
    { name: 'Gacrux', description: 'Mature' },
    { name: 'Pulcherrima', description: 'Forward' },
    { name: 'Achird', description: 'Friendly' },
    { name: 'Zubenelgenubi', description: 'Casual' },
    { name: 'Vindemiatrix', description: 'Gentle' },
    { name: 'Sadachbia', description: 'Lively' },
    { name: 'Sadaltager', description: 'Knowledgeable' },
    { name: 'Sulafat', description: 'Warm' }
  ];

  /**
   * Helper function to convert base64 audio data to an ArrayBuffer.
   * @param {string} base64 The base64-encoded string.
   * @returns {ArrayBuffer} The decoded ArrayBuffer.
   */
  const base64ToArrayBuffer = (base64) => {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  };

  /**
   * Helper function to convert raw PCM audio data into a playable WAV Blob.
   * This function creates a proper WAV header and combines it with the audio data.
   * The API returns signed 16-bit PCM data.
   * @param {Int16Array} pcmData The raw PCM audio data.
   * @param {number} sampleRate The sample rate of the audio.
   * @returns {Blob} The WAV audio Blob.
   */
  const pcmToWav = (pcmData, sampleRate) => {
    // Helper function to write a string to a DataView.
    const writeString = (view, offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    // Calculate total size of the file including the header.
    const buffer = new ArrayBuffer(44 + pcmData.length * 2);
    const view = new DataView(buffer);

    // Write the RIFF chunk descriptor.
    writeString(view, 0, 'RIFF'); // Chunk ID
    view.setUint32(4, 36 + pcmData.length * 2, true); // Chunk size
    writeString(view, 8, 'WAVE'); // Format

    // Write the FMT sub-chunk.
    writeString(view, 12, 'fmt '); // Sub-chunk 1 ID
    view.setUint32(16, 16, true); // Sub-chunk 1 size (16 for PCM)
    view.setUint16(20, 1, true); // Audio format (1 for PCM)
    view.setUint16(22, 1, true); // Number of channels (1 for mono)
    view.setUint32(24, sampleRate, true); // Sample rate
    view.setUint32(28, sampleRate * 2, true); // Byte rate (SampleRate * NumChannels * BitsPerSample/8)
    view.setUint16(32, 2, true); // Block align (NumChannels * BitsPerSample/8)
    view.setUint16(34, 16, true); // Bits per sample

    // Write the DATA sub-chunk.
    writeString(view, 36, 'data'); // Sub-chunk 2 ID
    view.setUint32(40, pcmData.length * 2, true); // Sub-chunk 2 size

    // Write the audio data.
    let offset = 44;
    for (let i = 0; i < pcmData.length; i++) {
      view.setInt16(offset, pcmData[i], true);
      offset += 2;
    }

    return new Blob([view], { type: 'audio/wav' });
  };

  /**
   * Fetches the audio from the Gemini API and plays it.
   */
  const generateSpeech = async (retries = 3) => {
    if (!text) {
      setError('Please enter some text to convert to speech.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAudioUrl(null);

    const payload = {
      contents: [{
        parts: [{ text: text }]
      }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice }
          }
        }
      },
      model: "gemini-2.5-flash-preview-tts"
    };

    const apiKey = "AIzaSyBVO5iORfjBWVNgJERNyKyvXWyIwLRCvKg";
    
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const part = result?.candidates?.[0]?.content?.parts?.[0];
      const audioData = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType;

      if (audioData && mimeType && mimeType.startsWith("audio/")) {
        // Extract the sample rate from the mimeType string.
        const sampleRateMatch = mimeType.match(/rate=(\d+)/);
        const sampleRate = sampleRateMatch ? parseInt(sampleRateMatch[1], 10) : 16000;

        // The API returns signed PCM16 audio data, which needs to be converted.
        const pcmData = base64ToArrayBuffer(audioData);
        const pcm16 = new Int16Array(pcmData);
        const wavBlob = pcmToWav(pcm16, sampleRate);
        const url = URL.createObjectURL(wavBlob);
        setAudioUrl(url);
      } else {
        throw new Error("Invalid audio data from API response.");
      }
    } catch (e) {
      if (retries > 0) {
        console.error(`Error generating speech. Retrying in ${Math.pow(2, 3 - retries)}s...`);
        await new Promise(res => setTimeout(res, Math.pow(2, 3 - retries) * 1000));
        await generateSpeech(retries - 1);
      } else {
        setError('Failed to generate speech. Please try again.');
        console.error('Error generating speech:', e);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4 font-sans">
      <style>
        {`
          @keyframes fade-in {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes scale-in {
            from { opacity: 0; transform: scale(0.9); }
            to { opacity: 1; transform: scale(1); }
          }
          .animate-fade-in {
            animation: fade-in 0.5s ease-out forwards;
          }
          .animate-scale-in {
            animation: scale-in 0.3s ease-out forwards;
          }
        `}
      </style>
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-lg space-y-6 border border-gray-100 animate-fade-in">
        <h1 className="text-4xl font-extrabold text-center text-gray-800 tracking-tight">
          Text to Speech
        </h1>
        
        {/* Text input area */}
        <textarea
          className="w-full p-4 text-lg border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500 focus:border-transparent transition duration-200 resize-none"
          rows="6"
          placeholder="Type or paste your text here..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        {/* Voice selection dropdown */}
        <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 sm:space-x-4">
          <label htmlFor="voice-select" className="text-gray-600 font-medium">
            Select Voice:
          </label>
          <select
            id="voice-select"
            className="w-full sm:w-auto p-3 border-2 border-gray-300 rounded-xl bg-white text-gray-700 cursor-pointer focus:outline-none focus:ring-4 focus:ring-blue-500 transition duration-200"
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
          >
            {voices.map((voice) => (
              <option key={voice.name} value={voice.name}>
                {voice.name} ({voice.description})
              </option>
            ))}
          </select>
        </div>

        {/* Generate and play button */}
        <button
          onClick={() => generateSpeech()}
          disabled={isLoading || !text}
          className={`w-full flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl font-bold text-white transition duration-300
            transform active:scale-95
            ${isLoading ? 'bg-gradient-to-r from-blue-300 to-blue-400 cursor-not-allowed' : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg hover:shadow-xl'}`}
        >
          {isLoading ? (
            <>
              <Loader className="animate-spin" size={20} />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <PlayCircle size={20} />
              <span>Generate and Play</span>
            </>
          )}
        </button>

        {/* Audio player and status messages */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative animate-scale-in" role="alert">
            <p className="font-bold">Error</p>
            <p className="block sm:inline">{error}</p>
          </div>
        )}

        {audioUrl && (
          <div className="flex flex-col items-center space-y-4 animate-scale-in">
            <h3 className="text-xl font-bold text-gray-700">Audio Preview:</h3>
            <audio controls src={audioUrl} className="w-full max-w-xs rounded-full shadow-md" />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
