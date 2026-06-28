import React, { useState, useEffect } from 'react';
import { Task, ChatMessage, Shortcut, TaskCategory } from './types';
import TaskForm from './components/TaskForm';
import TaskGrid from './components/TaskGrid';
import ActionPlanner from './components/ActionPlanner';
import TaskRescue from './components/TaskRescue';
import CompanionSidebar from './components/CompanionSidebar';
import Scheduler from './components/Scheduler';
import AIPrioritizer from './components/AIPrioritizer';
import AISchedulerAudit from './components/AISchedulerAudit';
import ProjectDescriptionDoc from './components/ProjectDescriptionDoc';
import { Sparkles, BrainCircuit, AlertTriangle, ShieldCheck, CheckCircle2, RefreshCw, Layers, LogIn, LogOut, Cloud } from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType, setCachedAccessToken } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, setDoc, updateDoc, onSnapshot, getDocs, writeBatch } from 'firebase/firestore';

const initialDemoTasks: Task[] = [
  {
    id: 'demo-task-1',
    title: 'CS301 Compiler Lab Project',
    description: 'Requires parsing context-free grammars and submitting a fully tested Python parser to the university portal.',
    category: 'assignment',
    deadline: new Date(Date.now() + 15 * 60 * 60 * 1000).toISOString(), // Due in 15 hours
    priority: 'high',
    importanceScore: 9,
    urgencyScore: 8,
    effortScore: 7,
    status: 'in_progress',
    roadblocks: [
      'Anxiety regarding parser recursion limits (Tip: Draft a dummy structure first)',
      'Social media notifications (Tip: Block off 45 mins with phone in another room)'
    ],
    actionPlan: [
      { id: 'ap-1', text: 'Review grammar constraints on paper', durationMinutes: 15, completed: true },
      { id: 'ap-2', text: 'Draft regex lexical analyzer code', durationMinutes: 25, completed: false },
      { id: 'ap-3', text: 'Implement parser logic and catch syntax errors', durationMinutes: 45, completed: false },
      { id: 'ap-4', text: 'Test with professor grammar presets', durationMinutes: 20, completed: false }
    ],
    timeAllocated: {
      date: '2026-06-28',
      startTime: '14:00',
      endTime: '16:00'
    }
  },
  {
    id: 'demo-task-2',
    title: 'Submit Server Invoices to Investor',
    description: 'Need to collate AWS hosting receipts and submit them for entrepreneur program seed budget reimbursement.',
    category: 'bill',
    deadline: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(), // Due in 3 hours
    priority: 'high',
    importanceScore: 10,
    urgencyScore: 10,
    effortScore: 3,
    status: 'pending',
    roadblocks: [
      'Locating invoice PDFs in personal inbox clutter (Tip: Search invoice+aws, download directly)'
    ],
    actionPlan: [
      { id: 'ap-5', text: 'Search and download May Receipts', durationMinutes: 10, completed: false },
      { id: 'ap-6', text: 'Upload files to the investor Google Drive share link', durationMinutes: 10, completed: false }
    ]
  }
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [rescueTaskId, setRescueTaskId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [isChatSending, setIsChatSending] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Firebase auth & subscription state
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Load and save state
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setIsAuthLoading(true);
      if (currentUser) {
        setUser(currentUser);
        
        const tasksRef = collection(db, `users/${currentUser.uid}/tasks`);
        const chatRef = collection(db, `users/${currentUser.uid}/chatMessages`);

        try {
          const tasksQuery = await getDocs(tasksRef);
          if (tasksQuery.empty) {
            const localTasksStr = localStorage.getItem('pulse_tasks');
            const tasksToMigrate = localTasksStr ? JSON.parse(localTasksStr) : initialDemoTasks;
            const batch = writeBatch(db);
            
            tasksToMigrate.forEach((t: Task) => {
              const docRef = doc(db, `users/${currentUser.uid}/tasks`, t.id);
              batch.set(docRef, {
                ...t,
                createdAt: t.createdAt || new Date().toISOString(),
                updatedAt: t.updatedAt || new Date().toISOString()
              });
            });

            const localChatStr = localStorage.getItem('pulse_chat');
            if (localChatStr) {
              const parsed = JSON.parse(localChatStr);
              const messagesToMigrate = parsed.messages || [];
              messagesToMigrate.forEach((msg: ChatMessage) => {
                const docRef = doc(db, `users/${currentUser.uid}/chatMessages`, msg.id);
                batch.set(docRef, msg);
              });
            }
            await batch.commit();
          }
        } catch (err) {
          console.error("Migration error: ", err);
        }

        const unsubscribeTasks = onSnapshot(tasksRef, (snapshot) => {
          const fetchedTasks: Task[] = [];
          snapshot.forEach((doc) => {
            fetchedTasks.push(doc.data() as Task);
          });
          fetchedTasks.sort((a, b) => {
            const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return bTime - aTime;
          });
          setTasks(fetchedTasks);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/tasks`);
        });

        const unsubscribeChat = onSnapshot(chatRef, (snapshot) => {
          const fetchedChat: ChatMessage[] = [];
          snapshot.forEach((doc) => {
            fetchedChat.push(doc.data() as ChatMessage);
          });
          fetchedChat.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
          setChatMessages(fetchedChat);
          
          const savedReplies = localStorage.getItem('pulse_chat_replies');
          if (savedReplies) {
            setSuggestedReplies(JSON.parse(savedReplies));
          } else {
            setSuggestedReplies([]);
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/chatMessages`);
        });

        setIsAuthLoading(false);

        return () => {
          unsubscribeTasks();
          unsubscribeChat();
        };

      } else {
        setUser(null);
        
        const savedTasks = localStorage.getItem('pulse_tasks');
        const savedChat = localStorage.getItem('pulse_chat');
        
        if (savedTasks) {
          setTasks(JSON.parse(savedTasks));
        } else {
          setTasks(initialDemoTasks);
          localStorage.setItem('pulse_tasks', JSON.stringify(initialDemoTasks));
        }

        if (savedChat) {
          const parsedChat = JSON.parse(savedChat);
          setChatMessages(parsedChat.messages || []);
          setSuggestedReplies(parsedChat.replies || []);
        } else {
          setChatMessages([]);
          setSuggestedReplies([]);
        }
        setIsAuthLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const saveTasksToStorage = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
    localStorage.setItem('pulse_tasks', JSON.stringify(updatedTasks));
  };

  const saveChatToStorage = (messages: ChatMessage[], replies: string[]) => {
    setChatMessages(messages);
    setSuggestedReplies(replies);
    localStorage.setItem('pulse_chat', JSON.stringify({ messages, replies }));
  };

  const handleSignIn = async () => {
    setGlobalError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      
      const credential = (result as any)._tokenResponse?.oauthAccessToken || 
                         (result as any).credential?.accessToken;
      if (credential) {
        setCachedAccessToken(credential);
      }

      const currentUser = result.user;
      const userRef = doc(db, 'users', currentUser.uid);
      await setDoc(userRef, {
        uid: currentUser.uid,
        email: currentUser.email || '',
        displayName: currentUser.displayName || '',
        photoURL: currentUser.photoURL || '',
        createdAt: new Date().toISOString()
      });
    } catch (err: any) {
      console.error(err);
      setGlobalError('Failed to authenticate with Google. Ensure popup windows are allowed.');
    }
  };

  const handleSignOut = async () => {
    setGlobalError(null);
    try {
      await signOut(auth);
    } catch (err: any) {
      console.error(err);
      setGlobalError('Failed to sign out cleanly.');
    }
  };

  // Add Task API handler
  const handleAddTask = async (taskInput: {
    title: string;
    description: string;
    category: TaskCategory;
    deadline: string;
  }) => {
    setGlobalError(null);
    try {
      const response = await fetch('/api/prioritize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskInput.title,
          description: taskInput.description,
          category: taskInput.category,
          deadline: taskInput.deadline,
          currentLocalTime: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze task with Pulse AI.');
      }

      const analysis = await response.json();
      
      const newTask: Task = {
        id: `task-${Date.now()}`,
        title: taskInput.title,
        description: taskInput.description,
        category: taskInput.category,
        deadline: taskInput.deadline,
        priority: analysis.priority || 'medium',
        importanceScore: analysis.importanceScore || 5,
        urgencyScore: analysis.urgencyScore || 5,
        effortScore: analysis.effortScore || 5,
        status: 'pending',
        roadblocks: analysis.roadblocks || [],
        actionPlan: (analysis.actionPlan || []).map((step: any, idx: number) => ({
          id: `ap-step-${Date.now()}-${idx}`,
          text: step.text,
          durationMinutes: step.durationMinutes,
          completed: false,
        })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const initialCoachGreeting: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: 'model',
        text: `Awesome! I have processed **"${newTask.title}"**. Based on the deadline, I scored its Urgency at **${newTask.urgencyScore}/10** and Importance at **${newTask.importanceScore}/10**. I've mapped out a **${newTask.actionPlan.length}-step micro plan** so we can begin immediately without freeze. Want me to help you draft the first step?`,
        timestamp: new Date().toISOString(),
        taskId: newTask.id,
      };

      if (user) {
        try {
          await setDoc(doc(db, `users/${user.uid}/tasks`, newTask.id), newTask);
          await setDoc(doc(db, `users/${user.uid}/chatMessages`, initialCoachGreeting.id), initialCoachGreeting);
          const replies = ["Help me with Step 1", "Draft an apology template", "Give me a motivation boost"];
          setSuggestedReplies(replies);
          localStorage.setItem('pulse_chat_replies', JSON.stringify(replies));
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/tasks/${newTask.id}`);
        }
      } else {
        const updatedTasks = [newTask, ...tasks];
        saveTasksToStorage(updatedTasks);
        saveChatToStorage([initialCoachGreeting], ["Help me with Step 1", "Draft an apology template", "Give me a motivation boost"]);
      }
      
      setSelectedTaskId(newTask.id);

    } catch (err: any) {
      console.error(err);
      setGlobalError(err.message || 'Error communicating with AI server. Please verify your GEMINI_API_KEY.');
    }
  };

  const handleToggleComplete = async (taskId: string) => {
    const t = tasks.find((item) => item.id === taskId);
    if (!t) return;
    const newStatus = t.status === 'completed' ? 'pending' : 'completed';
    const updatedActionPlan = t.actionPlan.map((step) => ({
      ...step,
      completed: newStatus === 'completed',
    }));

    if (user) {
      try {
        await updateDoc(doc(db, `users/${user.uid}/tasks`, taskId), {
          status: newStatus,
          actionPlan: updatedActionPlan,
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      const updated = tasks.map((item) => {
        if (item.id === taskId) {
          return { ...item, status: newStatus, actionPlan: updatedActionPlan };
        }
        return item;
      });
      saveTasksToStorage(updated);
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const t = tasks.find((item) => item.id === taskId);
    if (!t) return;

    const updatedPlan = t.actionPlan.map((s) => {
      if (s.id === subtaskId) {
        return { ...s, completed: !s.completed };
      }
      return s;
    });
    
    const allCompleted = updatedPlan.every((s) => s.completed);
    const anyCompleted = updatedPlan.some((s) => s.completed);
    let status = t.status;
    if (allCompleted) status = 'completed';
    else if (anyCompleted) status = 'in_progress';
    else status = 'pending';

    if (user) {
      try {
        await updateDoc(doc(db, `users/${user.uid}/tasks`, taskId), {
          actionPlan: updatedPlan,
          status,
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      const updated = tasks.map((item) => {
        if (item.id === taskId) {
          return { ...item, actionPlan: updatedPlan, status };
        }
        return item;
      });
      saveTasksToStorage(updated);
    }
  };

  const handleLockTimeBlock = async (taskId: string, date: string, startTime: string, endTime: string) => {
    const t = tasks.find((item) => item.id === taskId);
    if (!t) return;

    if (user) {
      try {
        await updateDoc(doc(db, `users/${user.uid}/tasks`, taskId), {
          timeAllocated: { date, startTime, endTime },
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      const updated = tasks.map((item) => {
        if (item.id === taskId) {
          return {
            ...item,
            timeAllocated: { date, startTime, endTime },
          };
        }
        return item;
      });
      saveTasksToStorage(updated);
    }
  };

  const handleClearTimeBlock = async (taskId: string) => {
    const t = tasks.find((item) => item.id === taskId);
    if (!t) return;

    if (user) {
      try {
        const docRef = doc(db, `users/${user.uid}/tasks`, taskId);
        await setDoc(docRef, {
          ...t,
          timeAllocated: null,
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      const updated = tasks.map((item) => {
        if (item.id === taskId) {
          const { timeAllocated, ...rest } = item;
          return rest as Task;
        }
        return item;
      });
      saveTasksToStorage(updated);
    }
  };

  const handleLaunchRescue = (taskId: string) => {
    setRescueTaskId(taskId);
  };

  const handleUpdateTaskRescueData = async (
    taskId: string,
    shortcuts: Shortcut[],
    microSprints: { text: string; durationMinutes: number }[]
  ) => {
    const t = tasks.find((item) => item.id === taskId);
    if (!t) return;

    const updatedActionPlan = microSprints.map((s, idx) => ({
      id: `ap-rescue-${Date.now()}-${idx}`,
      text: s.text,
      durationMinutes: s.durationMinutes,
      completed: false,
    }));

    if (user) {
      try {
        await updateDoc(doc(db, `users/${user.uid}/tasks`, taskId), {
          crisisShortcuts: shortcuts,
          actionPlan: updatedActionPlan,
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      const updated = tasks.map((item) => {
        if (item.id === taskId) {
          return {
            ...item,
            crisisShortcuts: shortcuts,
            actionPlan: updatedActionPlan,
          };
        }
        return item;
      });
      saveTasksToStorage(updated);
    }
  };

  // Chat message send logic
  const handleSendMessage = async (text: string) => {
    setIsChatSending(true);
    setGlobalError(null);

    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const currentChat = [...chatMessages, userMsg];
    
    if (user) {
      try {
        await setDoc(doc(db, `users/${user.uid}/chatMessages`, userMsg.id), userMsg);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/chatMessages/${userMsg.id}`);
      }
    } else {
      setChatMessages(currentChat);
    }

    const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: currentChat,
          taskContext: selectedTask,
          currentLocalTime: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to reach coaching companion');
      }

      const data = await response.json();
      
      const coachMsg: ChatMessage = {
        id: `msg-coach-${Date.now()}`,
        role: 'model',
        text: data.text,
        timestamp: new Date().toISOString(),
        taskId: selectedTaskId || undefined,
      };

      if (user) {
        try {
          await setDoc(doc(db, `users/${user.uid}/chatMessages`, coachMsg.id), coachMsg);
          setSuggestedReplies(data.suggestedReplies || []);
          localStorage.setItem('pulse_chat_replies', JSON.stringify(data.suggestedReplies || []));
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/chatMessages/${coachMsg.id}`);
        }
      } else {
        saveChatToStorage([...currentChat, coachMsg], data.suggestedReplies || []);
      }

    } catch (err: any) {
      console.error(err);
      setGlobalError('AI companion was unable to respond. Check backend configuration or API keys.');
    } finally {
      setIsChatSending(false);
    }
  };

  const handleClearChat = async () => {
    if (user) {
      try {
        const chatRef = collection(db, `users/${user.uid}/chatMessages`);
        const snapshot = await getDocs(chatRef);
        const batch = writeBatch(db);
        snapshot.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();
        setSuggestedReplies([]);
        localStorage.removeItem('pulse_chat_replies');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/chatMessages`);
      }
    } else {
      saveChatToStorage([], []);
    }
  };

  const handleResetApp = async () => {
    localStorage.clear();
    if (user) {
      try {
        const tasksRef = collection(db, `users/${user.uid}/tasks`);
        const chatRef = collection(db, `users/${user.uid}/chatMessages`);
        const [tasksSnap, chatSnap] = await Promise.all([getDocs(tasksRef), getDocs(chatRef)]);
        
        const batch = writeBatch(db);
        tasksSnap.forEach((doc) => batch.delete(doc.ref));
        chatSnap.forEach((doc) => batch.delete(doc.ref));
        
        initialDemoTasks.forEach((t) => {
          const docRef = doc(db, `users/${user.uid}/tasks`, t.id);
          batch.set(docRef, {
            ...t,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        });

        await batch.commit();
        setSelectedTaskId(null);
        setRescueTaskId(null);
        setSuggestedReplies([]);
        setGlobalError(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/tasks`);
      }
    } else {
      setTasks(initialDemoTasks);
      localStorage.setItem('pulse_tasks', JSON.stringify(initialDemoTasks));
      setSelectedTaskId(null);
      setRescueTaskId(null);
      setChatMessages([]);
      setSuggestedReplies([]);
      setGlobalError(null);
    }
  };

  const activeTask = tasks.find((t) => t.id === selectedTaskId) || null;
  const rescueTask = tasks.find((t) => t.id === rescueTaskId) || null;

  return (
    <div className="min-h-screen bg-dark-bg text-[#F5F5F5] flex flex-col selection:bg-neon selection:text-black font-sans">
      
      {/* Dynamic Header */}
      <header className="bg-dark-bg border-b border-white/10 py-6 px-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-4">
            <div className="w-3 h-3 bg-neon rounded-full shadow-[0_0_10px_#C1FF72] animate-pulse"></div>
            <div>
              <h1 className="text-2xl font-black font-display tracking-tighter text-[#F5F5F5] flex items-center gap-2 uppercase">
                PULSE
                <span className="text-[10px] font-mono font-bold bg-neon text-black px-2 py-0.5 uppercase tracking-wider">
                  AI COMPANION ACTIVE
                </span>
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                <p className="text-[10px] text-white/40 uppercase tracking-widest">PROACTIVE CRISIS INTERVENTION FOR STUDENTS & FOUNDERS</p>
                <span className="text-[9px] text-white/20 font-mono hidden sm:inline">•</span>
                <span className={`text-[9px] font-mono uppercase tracking-widest font-black ${user ? 'text-neon' : 'text-amber-400/80'}`}>
                  {user ? '● CLOUD SYNC ACTIVE' : '○ OFFLINE LOCAL MODE'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAuthLoading ? (
              <div className="w-6 h-6 border-2 border-neon border-t-transparent animate-spin rounded-full"></div>
            ) : user ? (
              <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-3 py-1.5">
                {user.photoURL && (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-5 h-5 rounded-none border border-neon"
                    referrerPolicy="no-referrer"
                  />
                )}
                <span className="font-mono text-[10px] text-white/80 uppercase hidden sm:inline">
                  {user.displayName?.split(' ')[0] || 'SYNCING'}
                </span>
                <button
                  id="btn-sign-out"
                  onClick={handleSignOut}
                  className="text-[9px] font-mono text-rose-400 hover:text-rose-300 font-bold tracking-widest uppercase cursor-pointer flex items-center gap-1 border-l border-white/10 pl-3"
                >
                  <LogOut className="w-3 h-3" />
                  SIGN OUT
                </button>
              </div>
            ) : (
              <button
                id="btn-sign-in"
                onClick={handleSignIn}
                className="flex items-center gap-1.5 bg-neon hover:bg-white text-black font-mono font-bold text-xs px-3.5 py-1.5 border border-neon hover:border-white transition-all cursor-pointer uppercase tracking-wider"
              >
                <LogIn className="w-3.5 h-3.5" />
                SIGN IN WITH GOOGLE
              </button>
            )}

            <button
              id="btn-reset-app-state"
              onClick={handleResetApp}
              className="flex items-center gap-1 bg-white/5 hover:bg-white hover:text-black text-white/60 font-mono text-xs px-3 py-1.5 border border-white/10 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              RESET DEMO
            </button>
          </div>

        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-8 relative">
        
        {/* Global Error Banner if API key missing */}
        {globalError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 flex items-start gap-3 shadow-xs">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 animate-bounce" />
            <div>
              <h4 className="text-sm font-bold font-display">Server Communication Disturbed</h4>
              <p className="text-xs text-rose-700 mt-1">{globalError}</p>
              <p className="text-[10px] text-rose-500 font-mono mt-1">Please ensure your GEMINI_API_KEY is configured in Settings &gt; Secrets.</p>
            </div>
          </div>
        )}

        {/* EMERGENCY RESCUE MODE MODAL CONTAINER */}
        {rescueTask && (
          <div className="animate-in fade-in zoom-in-95 duration-200">
            <TaskRescue
              task={rescueTask}
              onCloseRescue={() => setRescueTaskId(null)}
              onUpdateTaskRescueData={handleUpdateTaskRescueData}
            />
          </div>
        )}

        {/* Dynamic Matrix and Workspace Blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT AREA: Task Creator + Priority Matrix Dashboard (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Task Form */}
            <TaskForm onAddTask={handleAddTask} />

            {/* 2x2 Priority Grid */}
            <TaskGrid
              tasks={tasks}
              selectedTaskId={selectedTaskId}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
              onToggleComplete={handleToggleComplete}
            />

            {/* AI-Driven Prioritizer */}
            <AIPrioritizer
              tasks={tasks}
              onSelectTask={(taskId) => setSelectedTaskId(taskId)}
              selectedTaskId={selectedTaskId}
            />

            {/* Calendar Blocker Grid */}
            <Scheduler
              tasks={tasks}
              onLockTimeBlock={handleLockTimeBlock}
              onClearTimeBlock={handleClearTimeBlock}
            />

            {/* AI-Powered Calendar Blocker Schedule Audit */}
            <AISchedulerAudit
              tasks={tasks}
              onLockTimeBlock={handleLockTimeBlock}
              onClearTimeBlock={handleClearTimeBlock}
            />

          </div>

          {/* RIGHT AREA: AI Action Plan Control & Companion Sidebar (4 Cols) */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            
            {/* AI Action Steps */}
            <ActionPlanner
              task={activeTask}
              onToggleSubtask={handleToggleSubtask}
              onAllocateTime={(taskId) => {
                // Focus on calendar form on click
                const calendarForm = document.getElementById('scheduler-calendar-container');
                calendarForm?.scrollIntoView({ behavior: 'smooth' });
              }}
              onLaunchRescue={handleLaunchRescue}
            />

            {/* Coach AI Conversational Sidebar */}
            <CompanionSidebar
              messages={chatMessages}
              selectedTask={activeTask}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
              isSending={isChatSending}
              suggestedReplies={suggestedReplies}
            />

          </div>

        </div>

        {/* Google Doc Project Submission Section */}
        <div className="pt-4">
          <ProjectDescriptionDoc />
        </div>

      </main>

      {/* Minimal Aesthetic Footer */}
      <footer className="border-t border-white/10 bg-dark-bg py-8 text-xs text-white/40 font-mono mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">PULSE STATUS</span>
            <div className="flex gap-1 h-3 items-end">
              <div className="w-1 h-2 bg-white/20"></div>
              <div className="w-1.5 h-3.5 bg-neon"></div>
              <div className="w-1 h-1 bg-white/20"></div>
              <div className="w-1 h-2 bg-neon"></div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <span className="tracking-widest uppercase">FOCUS MODE: AGGRESSIVE ACCELERATION</span>
            <span>© 2026 PULSE COMPANION</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
