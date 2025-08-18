import React, { useState, useEffect, useRef } from 'react';
import { ethers } from "ethers";
import { Send, Users, Shield, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import ABI from "../abi.json";
const { Web3 } = require("web3");
const CONTRACT_ADDRESS = "";


const GroupChat = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(true);
  const [sendStatus, setSendStatus] = useState(null);
  const chatBoxRef = useRef(null);
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [message, setMessage] = useState('');

  

  // Simulate fetching messages from blockchain
  
  // Connect wallet
  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const web3 = new Web3(window.ethereum);
        await window.ethereum.request({ method: "eth_requestAccounts" });
        const accounts = await web3.eth.getAccounts();
        setAccount(accounts[0]);

        const chatContract = new web3.eth.Contract(ABI, CONTRACT_ADDRESS);
        setContract(chatContract);

        setConnected(true);
      } catch (error) {
        console.error("Wallet connection failed:", error);
        setConnected(false);
      }
    } else {
      alert("MetaMask not found! Please install MetaMask.");
    }
  };

  // Fetch messages from backend
  useEffect(() => {
    fetch("http://localhost:3001/messages")
      .then((res) => res.json())
      .then((data) => setMessages(data))
      .catch((err) => console.error("Error fetching messages:", err));
  }, []);

  // Post new message
  const sendMessage = async () => {
    try {
      const res = await fetch("http://localhost:3001/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderPrivateKey: "", // 🔴 for testing only
          content: newMessage,
        }),
      });
      const data = await res.json();
      console.log("Sent:", data);

      // Refresh messages after sending
      const updated = await fetch("http://localhost:3001/messages").then((r) =>
        r.json()
      );
      setMessages(updated);
      setNewMessage("");
    } catch (err) {
      console.error("Error posting message:", err);
    }
  };

  // Fetch messages from backend
  // const getMessages = async () => {
  //   try {
  //     const res = await fetch("http://localhost:3001/messages");
  //     const data = await res.json();
  //     console.log(data);
  //     if (Array.isArray(data)) {
  //       setMessages(data);
  //     }
  //   } catch (error) {
  //     console.error("Failed to fetch messages:", error);
  //   }
  // };

  // // Send message via MetaMask
  // const sendMessage = async () => {
  //   if (!window.ethereum || !account) return alert("Connect wallet first");
  //   if (!message) return;
  
  //   try {
  //     const provider = new ethers.BrowserProvider(window.ethereum);
  //     const signer = await provider.getSigner();
  //     const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
  
  //     const tx = await contract.postMessage(message);
  //     await tx.wait(); // wait for transaction confirmation
  
  //     setMessage("");
  //     getMessages(); // reload messages
  //   } catch (err) {
  //     console.error(err);
  //     alert("Failed to send message");
  //   }
  // };

  // Handle Enter key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages]);

  // Initial load and periodic refresh
  // useEffect(() => {
  //   getMessages();
  //   const interval = setInterval(getMessages, 5000);
  //   return () => clearInterval(interval);
  // }, []);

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

  // return (
  //   <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
  //     <div className="max-w-4xl mx-auto h-screen flex flex-col">
        
  //       {/* Header */}
  //       <div className="bg-black/20 backdrop-blur-xl rounded-t-2xl border border-purple-500/20 p-6">
  //         <div className="flex items-center justify-between">
  //           <div className="flex items-center space-x-3">
  //             <div className="p-2 bg-purple-600 rounded-lg">
  //               <Shield className="w-6 h-6 text-white" />
  //             </div>
  //             <div>
  //               <h1 className="text-2xl font-bold text-white">Blockchain Chat</h1>
  //               <p className="text-purple-300 text-sm">Decentralized & Secure</p>
  //             </div>
  //             {!connected ? (
  //           <button 
  //             onClick={connectWallet}
  //             className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
  //           >
  //             Connect Wallet
  //           </button>
  //         ) : (
  //           <div className="text-green-400">
  //             Connected: {account.slice(0, 6)}...{account.slice(-4)}
  //           </div>
  //         )}
  //           </div>
            
  //           <div className="flex items-center space-x-4">
  //             <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
  //               connected 
  //                 ? 'bg-green-500/20 text-green-300' 
  //                 : 'bg-red-500/20 text-red-300'
  //             }`}>
  //               <div className={`w-2 h-2 rounded-full ${
  //                 connected ? 'bg-green-400' : 'bg-red-400'
  //               } ${connected ? 'animate-pulse' : ''}`}></div>
  //               <span>{connected ? 'Connected' : 'Disconnected'}</span>
  //             </div>
              
  //             <div className="flex items-center space-x-1 text-purple-300">
  //               <Users className="w-4 h-4" />
  //               <span className="text-sm">{messages.length > 0 ? 'Active' : 'Waiting'}</span>
  //             </div>
  //           </div>
  //         </div>
  //       </div>

  //       {/* Chat Messages */}
  //       <div 
  //         ref={chatBoxRef}
  //         className="flex-1 bg-black/10 backdrop-blur-xl border-x border-purple-500/20 p-6 overflow-y-auto space-y-4 min-h-0"
  //       >
        //   {messages.length === 0 ? (
        //     <div className="flex flex-col items-center justify-center h-full text-purple-300">
        //       <Shield className="w-16 h-16 mb-4 opacity-50" />
        //       <p className="text-lg mb-2">Welcome to Blockchain Chat</p>
        //       <p className="text-sm opacity-75">Send your first message to get started</p>
        //     </div>
        //   ) : (
        //     messages.map((msg, index) => (
        //       <div key={index} className="group">
        //         <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all duration-200">
        //           <div className="flex items-center justify-between mb-2">
        //             <div className="flex items-center space-x-2">
        //               <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
        //                 {formatAddress(msg.sender).charAt(0).toUpperCase()}
        //               </div>
        //               <span className="font-medium text-white">
        //                 {formatAddress(msg.sender)}
        //               </span>
        //             </div>
        //             <span className="text-xs text-purple-300 opacity-75">
        //               {formatTime(msg.timestamp)}
        //             </span>
        //           </div>
        //           <div className="text-gray-100 leading-relaxed ml-10">
        //             {msg.content}
        //           </div>
        //         </div>
        //       </div>
        //     ))
        //   )}
        // </div>

  //       {/* Status Messages */}
  //       {sendStatus && (
  //         <div className="mx-6 mb-2">
  //           <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm ${
  //             sendStatus === 'success' 
  //               ? 'bg-green-500/20 text-green-300 border border-green-500/20' 
  //               : 'bg-red-500/20 text-red-300 border border-red-500/20'
  //           }`}>
  //             {sendStatus === 'success' ? (
  //               <CheckCircle2 className="w-4 h-4" />
  //             ) : (
  //               <AlertCircle className="w-4 h-4" />
  //             )}
  //             <span>
  //               {sendStatus === 'success' 
  //                 ? 'Message sent to blockchain successfully!' 
  //                 : 'Failed to send message. Please try again.'
  //               }
  //             </span>
  //           </div>
  //         </div>
  //       )}

  //       {/* Message Input */}
        <div className="bg-black/20 backdrop-blur-xl rounded-b-2xl border border-purple-500/20 border-t-0 p-6">
          <div className="flex space-x-4">
            <div className="flex-1 relative">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message on the blockchain..."
                className="w-full bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-300 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20 resize-none"
                rows="1"
                style={{ minHeight: '48px', maxHeight: '120px' }}
                disabled={loading}
              />
            </div>
            
            <button
              onClick={sendMessage}
              disabled={loading || !newMessage.trim()}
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
           </div>
          
           <div className="mt-3 flex items-center justify-between text-xs text-purple-300">
             <span>Messages are stored securely on the blockchain</span>
             <span>Press Enter to send • Shift+Enter for new line</span>
           </div>
         </div>
  //     </div>
  //   </div>
  // );

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-2">Group Chat</h1>

      <div className="border p-2 mb-2 h-64 overflow-y-auto">
        {messages.map((msg, i) => (
          <div key={i} className="mb-2">
            <strong>{msg.sender || "Anon"}:</strong> {msg.content}{" "}
            <span className="text-xs text-gray-500">
              {msg.timestamp ? new Date(msg.timestamp * 1000).toLocaleString() : ""}
            </span>
          </div>
        ))}
      </div>

      <input
        type="text"
        className="border p-1 mr-2"
        value={newMessage}
        onChange={(e) => setNewMessage(e.target.value)}
        placeholder="Type message..."
      />
      <button
        onClick={sendMessage}
        className="bg-blue-500 text-white px-3 py-1 rounded"
      >
        Send
      </button>
    </div>
  );
};

export default GroupChat;