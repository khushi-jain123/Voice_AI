import React, { useState, useEffect, useRef } from 'react';
import { Phone, Send, Info, Sparkles, Mic, MicOff } from 'lucide-react';
import { createWebCall, getLatestCall } from './api';
import CallCard from './components/CallCard';
import { RetellWebClient } from 'retell-client-js-sdk';

const retellWebClient = new RetellWebClient();

function App() {
  const [loading, setLoading] = useState(false);
  const [latestCall, setLatestCall] = useState(null);
  const [error, setError] = useState(null);
  const [isCalling, setIsCalling] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const callInitiated = useRef(false);

  const fetchLatestCall = async () => {
    try {
      const response = await getLatestCall();
      if (response.data) {
        setLatestCall(response.data);
      }
    } catch (err) {
      console.error('Error fetching latest call:', err);
    }
  };

  useEffect(() => {
    fetchLatestCall();
    const interval = setInterval(() => {
      if (latestCall?.status === 'calling') {
        fetchLatestCall();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [latestCall?.status]);

  // Request Mic Access
  const enableMic = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicEnabled(true);
    } catch (err) {
      setError("Microphone access denied. Please enable it to use the voice agent.");
    }
  };

  const startWebCall = async () => {
    if (callInitiated.current || !micEnabled) return;
    callInitiated.current = true;
    setLoading(true);
    setError(null);
    setIsCalling(true);

    try {
      const response = await createWebCall();
      const { access_token } = response.data;

      if (access_token.startsWith('mock-')) {
        console.log('Mock Mode: Connection simulated');
        // Fake connection for UI feedback
        setTimeout(() => setLoading(false), 2000);
      } else {
        await retellWebClient.startCall({
          accessToken: access_token,
        });
        setLoading(false);
      }

      fetchLatestCall();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to initiate voice agent');
      setIsCalling(false);
      callInitiated.current = false;
    } finally {
      setLoading(false);
    }
  };

  const stopWebCall = () => {
    if (!retellWebClient) return;
    try {
      retellWebClient.stopCall();
      setIsCalling(false);
      callInitiated.current = false;
    } catch (err) {
      console.error("Stop call error", err);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center justify-center">
        {!micEnabled ? (
          <button
            onClick={enableMic}
            className="voice-button"
            title="Enable Microphone"
          >
            <Mic className="w-10 h-10 text-white" />
          </button>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <button
              disabled={loading}
              onClick={isCalling ? stopWebCall : startWebCall}
              className={`voice-button ${isCalling ? 'active' : ''}`}
            >
              {loading ? (
                <div className="w-8 h-8 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Mic className="w-10 h-10 text-white" />
              )}
            </button>
            {isCalling && (
              <p className="text-blue-600 font-medium text-sm animate-pulse">
                Listening...
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-8 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs max-w-xs text-center">
          {error}
        </div>
      )}
    </div>
  );
}

export default App;
