import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Phone, Mic, Volume2, CheckCircle, PhoneCall } from 'lucide-react';
import { trackEvent } from '@/utils/tracking';
import Vapi from '@vapi-ai/web';

// Transcript message type
interface TranscriptMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  isFinal?: boolean;
}

// VAPI Widget Integration Component
export default function VapiVoiceAgent() {
  const [isVapiLoaded, setIsVapiLoaded] = useState(false);
  const [callStatus, setCallStatus] = useState<'idle' | 'loading' | 'active' | 'ended'>('idle');
  const [vapiInstance, setVapiInstance] = useState<Vapi | null>(null);
  const [transcriptMessages, setTranscriptMessages] = useState<TranscriptMessage[]>([]);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [assistantSpeaking, setAssistantSpeaking] = useState<string>('');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const lastAssistantMessageRef = useRef<string>('');

  useEffect(() => {
    // Initialize VAPI instance
    try {
      console.log('🔄 Initializing VAPI SDK...');
      const vapi = new Vapi('a2858f85-71f7-4afc-97fa-fb908fe94d77');

      // Set up event listeners
      vapi.on('call-start', () => {
        console.log('📞 Call started');
        setCallStatus('active');
        trackEvent('vapi_call_started');
      });

      vapi.on('call-end', () => {
        console.log('📞 Call ended');

        // Add final assistant message if one was being spoken
        if (assistantSpeaking && assistantSpeaking !== lastAssistantMessageRef.current) {
          setTranscriptMessages(prev => [...prev, {
            role: 'assistant',
            text: assistantSpeaking,
            timestamp: new Date(),
            isFinal: true
          }]);
          lastAssistantMessageRef.current = assistantSpeaking;
        }

        setCallStatus('ended');
        setAssistantSpeaking('');
        trackEvent('vapi_call_ended');

        // Reset to idle after 3 seconds
        setTimeout(() => {
          setCallStatus('idle');
        }, 3000);
      });

      // Listen for assistant speech
      vapi.on('message', (message: any) => {
        // When assistant starts speaking - capture streaming text
        if (message.type === 'assistant-transcription') {
          setAssistantSpeaking(message.transcript || message.text || '');
        }
      });

      vapi.on('volume-level', (volume: number) => {
        // You can use this to show audio visualizations
        // console.log('🔊 Volume:', volume);
      });

      vapi.on('error', (error: any) => {
        console.error('❌ VAPI error:', error);
        setCallStatus('idle');
        trackEvent('vapi_error', { error: error.message });
      });

      vapi.on('message', (message: any) => {
        console.log('💬 VAPI message:', message);

        // Handle user transcript messages
        if (message.type === 'transcript') {
          if (message.role === 'user') {
            if (message.transcriptType === 'final') {
              // Final user transcript - add to messages
              setTranscriptMessages(prev => [...prev, {
                role: 'user',
                text: message.transcript,
                timestamp: new Date(),
                isFinal: true
              }]);
              setInterimTranscript('');
            } else if (message.transcriptType === 'partial') {
              // Interim user transcript - show as typing
              setInterimTranscript(message.transcript);
            }
          }
        }
      });

      vapi.on('speech-start', () => {
        console.log('🎤 User started speaking');
        setAssistantSpeaking('');
      });

      vapi.on('speech-end', () => {
        console.log('🎤 User stopped speaking');
      });

      setVapiInstance(vapi);
      setIsVapiLoaded(true);
      console.log('✅ VAPI SDK initialized successfully');
      trackEvent('vapi_sdk_loaded');
    } catch (error) {
      console.error('❌ Failed to initialize VAPI:', error);
      trackEvent('vapi_sdk_load_error');
    }

    return () => {
      // Clean up VAPI instance
      if (vapiInstance) {
        try {
          vapiInstance.stop();
        } catch (e) {
          console.error('Error stopping VAPI:', e);
        }
      }
    };
  }, []);

  const startCall = async () => {
    if (!vapiInstance) {
      console.error('VAPI instance not initialized');
      return;
    }

    try {
      setCallStatus('loading');
      setTranscriptMessages([]); // Clear previous transcript
      setInterimTranscript('');
      setAssistantSpeaking('');
      lastAssistantMessageRef.current = '';
      await vapiInstance.start('13de1100-4678-4b35-95e5-09d1af0445f6');
      console.log('✅ Call started successfully');
    } catch (error) {
      console.error('❌ Failed to start call:', error);
      setCallStatus('idle');
    }
  };

  const endCall = () => {
    if (!vapiInstance) return;

    try {
      // Add final assistant message before ending
      if (assistantSpeaking && assistantSpeaking !== lastAssistantMessageRef.current) {
        setTranscriptMessages(prev => [...prev, {
          role: 'assistant',
          text: assistantSpeaking,
          timestamp: new Date(),
          isFinal: true
        }]);
        lastAssistantMessageRef.current = assistantSpeaking;
      }

      vapiInstance.stop();
      setCallStatus('idle');
      setInterimTranscript('');
      setAssistantSpeaking('');
    } catch (error) {
      console.error('❌ Failed to end call:', error);
    }
  };

  // Auto-scroll transcript to bottom
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcriptMessages, interimTranscript, assistantSpeaking]);

  // Listen for when assistant finishes speaking to add message
  useEffect(() => {
    if (assistantSpeaking && assistantSpeaking !== lastAssistantMessageRef.current) {
      // Debounce: wait 1 second after last update to add message
      const timer = setTimeout(() => {
        if (assistantSpeaking.trim() && assistantSpeaking !== lastAssistantMessageRef.current) {
          setTranscriptMessages(prev => [...prev, {
            role: 'assistant',
            text: assistantSpeaking,
            timestamp: new Date(),
            isFinal: true
          }]);
          lastAssistantMessageRef.current = assistantSpeaking;
          setAssistantSpeaking(''); // Clear after adding
        }
      }, 1500); // Wait 1.5s after assistant stops updating

      return () => clearTimeout(timer);
    }
  }, [assistantSpeaking]);

  return (
    <Card className="max-w-4xl mx-auto hover-elevate border-primary/20 bg-gradient-to-br from-background via-background to-primary/5">
      <CardHeader className="text-center">
        <CardTitle className="flex flex-col items-center space-y-4">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/20">
            <Phone className="w-8 h-8 text-primary animate-pulse" />
          </div>
          <div>
            <h3 className="font-display font-bold text-2xl text-foreground mb-2">
              Talk to Amy - Our AI Assistant
            </h3>
            <p className="text-muted-foreground text-base font-normal max-w-2xl">
              Book your discovery call by speaking with Amy, our intelligent voice assistant.
              She'll guide you through the scheduling process in real-time.
            </p>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Status Indicator */}
        <div className="flex items-center justify-center space-x-4 p-4 bg-muted/20 rounded-lg border">
          {callStatus === 'idle' && isVapiLoaded && (
            <>
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="font-semibold text-foreground">Ready to Talk</span>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                <Mic className="w-3 h-3 mr-1" />
                Voice AI Active
              </Badge>
            </>
          )}

          {callStatus === 'loading' && (
            <>
              <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
              <span className="font-semibold text-foreground">Connecting...</span>
              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                Loading
              </Badge>
            </>
          )}

          {callStatus === 'active' && (
            <>
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="font-semibold text-foreground">Call in Progress</span>
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                <Volume2 className="w-3 h-3 mr-1 animate-pulse" />
                Speaking with Amy
              </Badge>
            </>
          )}

          {callStatus === 'ended' && (
            <>
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span className="font-semibold text-foreground">Call Ended</span>
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                <CheckCircle className="w-3 h-3 mr-1" />
                Thank You!
              </Badge>
            </>
          )}
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 bg-primary/5 rounded-lg border border-primary/10">
            <div className="flex justify-center mb-2">
              <Mic className="w-6 h-6 text-primary" />
            </div>
            <h4 className="font-semibold text-sm mb-1">Natural Speech</h4>
            <p className="text-xs text-muted-foreground">
              Speak naturally - Amy understands you
            </p>
          </div>

          <div className="text-center p-4 bg-primary/5 rounded-lg border border-primary/10">
            <div className="flex justify-center mb-2">
              <Volume2 className="w-6 h-6 text-primary" />
            </div>
            <h4 className="font-semibold text-sm mb-1">Real-time Response</h4>
            <p className="text-xs text-muted-foreground">
              Instant replies with human-like voice
            </p>
          </div>

          <div className="text-center p-4 bg-primary/5 rounded-lg border border-primary/10">
            <div className="flex justify-center mb-2">
              <CheckCircle className="w-6 h-6 text-primary" />
            </div>
            <h4 className="font-semibold text-sm mb-1">Smart Scheduling</h4>
            <p className="text-xs text-muted-foreground">
              Books your call automatically
            </p>
          </div>
        </div>

        {/* VAPI Call Interface */}
        <div className="relative min-h-[300px] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-xl border-2 border-primary/20 shadow-2xl overflow-hidden p-8">
          <div className="flex flex-col items-center justify-center space-y-6">
            {/* Main Call Button */}
            {callStatus === 'idle' && (
              <div className="text-center space-y-4">
                <Button
                  ref={buttonRef}
                  onClick={startCall}
                  disabled={!isVapiLoaded}
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-white px-12 py-8 text-xl font-bold rounded-full shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                >
                  <PhoneCall className="w-8 h-8 mr-3 animate-pulse" />
                  Start Voice Call with Amy
                </Button>
                {!isVapiLoaded && (
                  <p className="text-sm text-muted-foreground animate-pulse">
                    Loading voice assistant...
                  </p>
                )}
              </div>
            )}

            {callStatus === 'loading' && (
              <div className="text-center space-y-4">
                <div className="w-24 h-24 border-8 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-white text-lg font-semibold">Connecting to Amy...</p>
              </div>
            )}

            {callStatus === 'active' && (
              <div className="w-full space-y-6">
                {/* Call Status Header */}
                <div className="text-center space-y-4">
                  <div className="relative inline-block">
                    <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary/60 rounded-full flex items-center justify-center animate-pulse shadow-2xl">
                      <Volume2 className="w-10 h-10 text-white animate-bounce" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-gray-900 animate-ping"></div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-white text-xl font-bold">Call in Progress</p>
                    <p className="text-primary text-sm">Speaking with Amy...</p>
                  </div>
                </div>

                {/* Real-time Transcript */}
                <div className="bg-gray-950/50 rounded-lg border border-primary/20 p-4 max-h-[400px] overflow-y-auto" ref={transcriptRef}>
                  <h4 className="text-white font-semibold mb-3 flex items-center text-sm">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                    Live Transcript
                  </h4>

                  {transcriptMessages.length === 0 && !interimTranscript && (
                    <p className="text-muted-foreground text-sm italic text-center py-4">
                      Conversation will appear here...
                    </p>
                  )}

                  <div className="space-y-3">
                    {transcriptMessages.map((msg, index) => (
                      <div
                        key={index}
                        className={`p-3 rounded-lg ${
                          msg.role === 'assistant'
                            ? 'bg-primary/10 border-l-4 border-primary'
                            : 'bg-blue-500/10 border-l-4 border-blue-500'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-xs font-semibold ${
                            msg.role === 'assistant' ? 'text-primary' : 'text-blue-400'
                          }`}>
                            {msg.role === 'assistant' ? '🤖 Amy' : '👤 You'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {msg.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-white text-sm">{msg.text}</p>
                      </div>
                    ))}

                    {/* Interim transcript (user is speaking) */}
                    {interimTranscript && (
                      <div className="p-3 rounded-lg bg-blue-500/10 border-l-4 border-blue-500 opacity-70">
                        <div className="flex items-center mb-1">
                          <span className="text-xs font-semibold text-blue-400">
                            👤 You (speaking...)
                          </span>
                        </div>
                        <p className="text-white text-sm italic">{interimTranscript}</p>
                      </div>
                    )}

                    {/* Assistant speaking (streaming) */}
                    {assistantSpeaking && (
                      <div className="p-3 rounded-lg bg-primary/10 border-l-4 border-primary opacity-70">
                        <div className="flex items-center mb-1">
                          <span className="text-xs font-semibold text-primary">
                            🤖 Amy (speaking...)
                          </span>
                        </div>
                        <p className="text-white text-sm italic">{assistantSpeaking}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* End Call Button */}
                <div className="text-center">
                  <Button
                    onClick={endCall}
                    variant="destructive"
                    size="lg"
                    className="px-8 py-4 text-base font-semibold rounded-full"
                  >
                    <Phone className="w-5 h-5 mr-2" />
                    End Call
                  </Button>
                </div>
              </div>
            )}

            {callStatus === 'ended' && (
              <div className="text-center space-y-4">
                <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-12 h-12 text-green-500" />
                </div>
                <p className="text-white text-xl font-semibold">Call Ended</p>
                <p className="text-muted-foreground">Thank you for using our voice assistant!</p>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-muted/10 rounded-lg p-4 border border-muted/20">
          <h4 className="font-semibold text-foreground mb-3 flex items-center">
            <span className="w-2 h-2 bg-primary rounded-full mr-2"></span>
            How it Works
          </h4>
          <ol className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start">
              <span className="font-bold text-primary mr-2">1.</span>
              <span>Click "Start Voice Call" to begin talking with Amy</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-primary mr-2">2.</span>
              <span>Amy will ask for your name, email, and preferred time</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-primary mr-2">3.</span>
              <span>Choose from available time slots for your 45-minute discovery call</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-primary mr-2">4.</span>
              <span>Confirm your booking - you'll receive an email confirmation immediately</span>
            </li>
          </ol>
        </div>

        {/* Note about voice permissions */}
        {!isVapiLoaded && (
          <div className="text-center text-sm text-muted-foreground p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <p>Loading voice assistant... Please ensure your browser allows microphone access.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
