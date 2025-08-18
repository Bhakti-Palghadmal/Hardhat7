import React, { useEffect, useRef, useState } from "react";
import { ethers } from "ethers";
import { Send, Users, Shield, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';


const WS_URL = "ws://localhost:3001";       // your server
const HTTP_URL = "http://localhost:3001";   // optional fallback

export default function GroupChat() {
  const [account, setAccount] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [connected, setConnected] = useState(true);
  const [loading, setLoading] = useState(false);
  const [sendStatus, setSendStatus] = useState(null);
  const chatBoxRef = useRef(null);
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [message, setMessage] = useState('');
  const wsRef = useRef(null);

  // Connect wallet
  const connectWallet = async () => {
    if (!window.ethereum) return alert("MetaMask not found");
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    setAccount(accounts[0]);
  };

  // Open WS and wire events
  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => console.log("WS connected");
    ws.onclose = () => console.log("WS disconnected");

    ws.onmessage = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.type === "history") {
        setMessages(msg.payload || []);
      } else if (msg.type === "chat") {
        setMessages((prev) => [...prev, msg.payload]);
      } else if (msg.type === "error") {
        console.warn("Server error:", msg.payload);
      }
    };

    return () => ws.close();
  }, []);

  // Optional: initial fetch via HTTP if you prefer
  // useEffect(() => {
  //   fetch(`${HTTP_URL}/messages`).then(r => r.json()).then(setMessages);
  // }, []);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (!account) { await connectWallet(); if (!account) return; }

    // Build canonical string to sign (MUST match server)
    const timestamp = Date.now().toString();
    const toSign = [
      "GroupChat",
      `sender:${account}`,
      `timestamp:${timestamp}`,
      `content:${content}`,
    ].join("\n");

    try {
      // sign with MetaMask (no gas)
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const signature = await signer.signMessage(toSign);

      const payload = {
        type: "chat",
        payload: { sender: account, content, signature, timestamp },
      };

      wsRef.current?.send(JSON.stringify(payload));
      setContent("");
    } catch (err) {
      console.error("sign/send error:", err);
      alert("Failed to sign or send message");
    }
  };

  // Format timestamp
  const formatTime = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Truncate address for display
  const formatAddress = (address) => {
    if (!address) return 'Anonymous';
    return address.length > 10 ?
      `${address.slice(0, 6)}...${address.slice(-4)}` :
      address;
  };

  // handle account changes
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = (accs) => setAccount(accs[0] || null);
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    return () => window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-4xl mx-auto h-[90vh] flex flex-col">

        {/* Header */}
        <div className="bg-black/20 backdrop-blur-xl rounded-t-2xl border border-purple-500/20 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-600 rounded-lg">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Blockchain Chat</h1>
                <p className="text-purple-300 text-sm">Decentralized & Secure</p>
              </div>

              {account ? (
                <div className="text-green-400">
                  Connected: {account.slice(0, 6)}…{account.slice(-4)}
                </div>
              ) : (
                <button onClick={connectWallet} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">Connect MetaMask</button>
              )}
            </div>

            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${connected
                ? 'bg-green-500/20 text-green-300'
                : 'bg-red-500/20 text-red-300'
                }`}>
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'
                  } ${connected ? 'animate-pulse' : ''}`}></div>
                <span>{connected ? 'Connected' : 'Disconnected'}</span>
              </div>

              <div className="flex items-center space-x-1 text-purple-300">
                <Users className="w-4 h-4" />
                <span className="text-sm">{messages.length > 0 ? 'Active' : 'Waiting'}</span>
              </div>
            </div>
          </div>
        </div>


        {/* Chat Area */}
        <div ref={chatBoxRef}
          className="flex-1 bg-black/10 backdrop-blur-xl border-x border-purple-500/20 p-6 overflow-y-auto space-y-4 min-h-0">

          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-purple-300">
              <Shield className="w-16 h-16 mb-4 opacity-50" />
              <p className="text-lg mb-2">Welcome to Blockchain Chat</p>
              <p className="text-sm opacity-75">Send your first message to get started</p>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className="group">
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all duration-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {formatAddress(msg.sender).charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-white">
                        {formatAddress(msg.sender)}
                      </span>
                    </div>
                    <span className="text-xs text-purple-300 opacity-75">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <div className="text-gray-100 leading-relaxed ml-10">
                    {msg.content}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* <div style={{
            border: "1px solid #ddd",
            borderRadius: 8,
            padding: 12,
            height: 360,
            overflowY: "auto",
            marginBottom: 12,
            background: "#fafafa"
          }}>
            {messages.length === 0 ? (
              <div style={{ opacity: 0.6 }}>No messages yet…</div>
            ) : (
              messages.map((m, i) => (
                <div key={i} style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 600 }}>
                    {m.sender.slice(0, 6)}…{m.sender.slice(-4)}
                    <span style={{ marginLeft: 8, fontSize: 12, opacity: 0.6 }}>
                      {new Date(Number(m.timestamp)).toLocaleString()}
                    </span>
                  </div>
                  <div>{m.content}</div>
                </div>
              ))
            )}
          </div> */}

      <form onSubmit={sendMessage} >
        <div className="bg-black/20 backdrop-blur-xl rounded-b-2xl border border-purple-500/20 border-t-0 p-6">
          <div className="flex space-x-4">
            <div className="flex-1 relative">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Type your message on the blockchain..."
                className="w-full bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-300 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20 resize-none"
                rows="1"
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-all duration-200 flex items-center space-x-2 min-w-[100px] justify-center"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="hidden sm:inline">Sending</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </>
              )}
            </button>
            {/* <form onSubmit={sendMessage} style={{ display: "flex", gap: 8 }}>
              <input
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Type a message to sign…"
                style={{ flex: 1, padding: "10px 12px", borderRadius: 6, border: "1px solid #ccc" }}
              />
              <button type="submit">Send</button> */}
            
          </div>

        </div>
      </form>

      <p style={{ marginTop: 8, fontSize: 12, opacity: 0.7 }}>
        Messages are <b>off-chain</b> but <b>cryptographically signed</b> with your wallet.
      </p>
    </div >
    </div >
  );
}
