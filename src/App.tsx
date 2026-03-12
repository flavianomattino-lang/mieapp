/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  TrendingUp, 
  PiggyBank, 
  Target, 
  ChevronRight, 
  PlusCircle, 
  MinusCircle,
  X,
  Wallet,
  Edit3,
  Archive,
  RotateCcw,
  Eye,
  EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Transaction {
  id: string;
  amount: number;
  date: number;
  type: 'deposit' | 'withdrawal';
}

interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  color: string;
  startDate: string;
  isArchived?: boolean;
  notified?: boolean;
  createdAt: number;
  transactions: Transaction[];
}

const COLORS = [
  'bg-emerald-500',
  'bg-blue-500',
  'bg-purple-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-indigo-500',
  'bg-cyan-500',
];

export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isNewGoalModalOpen, setIsNewGoalModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [notifications, setNotifications] = useState<{id: string, message: string, goalName: string}[]>([]);
  const [transactionType, setTransactionType] = useState<'deposit' | 'withdrawal'>('deposit');
  
  // Form states
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [amountInput, setAmountInput] = useState('');

  // Load data
  useEffect(() => {
    const savedGoals = localStorage.getItem('salvasubito_goals');
    if (savedGoals) {
      try {
        setGoals(JSON.parse(savedGoals));
      } catch (e) {
        console.error("Failed to parse goals", e);
      }
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem('salvasubito_goals', JSON.stringify(goals));
  }, [goals]);

  const totalSaved = goals.reduce((acc, goal) => acc + goal.currentAmount, 0);
  const totalTarget = goals.reduce((acc, goal) => acc + goal.targetAmount, 0);
  const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newTarget) return;

    const newGoal: Goal = {
      id: editingGoal ? editingGoal.id : crypto.randomUUID(),
      name: newName,
      targetAmount: parseFloat(newTarget),
      currentAmount: editingGoal ? editingGoal.currentAmount : 0,
      color: newColor,
      startDate: newStartDate,
      isArchived: editingGoal ? editingGoal.isArchived : false,
      notified: editingGoal ? (editingGoal.currentAmount < parseFloat(newTarget) ? false : editingGoal.notified) : false,
      createdAt: editingGoal ? editingGoal.createdAt : Date.now(),
      transactions: editingGoal ? editingGoal.transactions : []
    };

    if (editingGoal) {
      setGoals(goals.map(g => g.id === editingGoal.id ? newGoal : g));
    } else {
      setGoals([...goals, newGoal]);
    }

    setNewName('');
    setNewTarget('');
    setEditingGoal(null);
    setIsNewGoalModalOpen(false);
  };

  const handleEditClick = (goal: Goal) => {
    setEditingGoal(goal);
    setNewName(goal.name);
    setNewTarget(goal.targetAmount.toString());
    setNewStartDate(goal.startDate);
    setNewColor(goal.color);
    setIsNewGoalModalOpen(true);
  };

  const handleArchiveToggle = (id: string) => {
    setGoals(goals.map(g => g.id === id ? { ...g, isArchived: !g.isArchived } : g));
  };

  const handleDeleteGoal = (id: string) => {
    if (confirm('Sei sicuro di voler eliminare questo obiettivo?')) {
      setGoals(goals.filter(g => g.id !== id));
    }
  };

  const handleTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || !amountInput) return;

    const amount = parseFloat(amountInput);
    const finalAmount = transactionType === 'deposit' ? amount : -amount;

    const updatedGoals = goals.map(g => {
      if (g.id === selectedGoal.id) {
        const newTransaction: Transaction = {
          id: crypto.randomUUID(),
          amount: finalAmount,
          date: Date.now(),
          type: transactionType
        };
        
        const newAmount = Math.max(0, g.currentAmount + finalAmount);
        const reachedTarget = newAmount >= g.targetAmount;
        
        if (reachedTarget && !g.notified && transactionType === 'deposit') {
          const notificationId = crypto.randomUUID();
          setNotifications(prev => [...prev, { 
            id: notificationId, 
            message: "Obiettivo Raggiunto! 🎉", 
            goalName: g.name 
          }]);
          
          // Auto-remove notification after 5 seconds
          setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== notificationId));
          }, 5000);
        }

        return {
          ...g,
          currentAmount: newAmount,
          notified: reachedTarget ? (transactionType === 'deposit' ? true : g.notified) : false,
          transactions: [newTransaction, ...g.transactions]
        };
      }
      return g;
    });

    setGoals(updatedGoals);
    setAmountInput('');
    setIsTransactionModalOpen(false);
    setSelectedGoal(null);
  };

  const openTransactionModal = (goal: Goal, type: 'deposit' | 'withdrawal') => {
    setSelectedGoal(goal);
    setTransactionType(type);
    setIsTransactionModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      {/* Notifications */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {notifications.map((notification) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-4 pointer-events-auto min-w-[280px] border border-white/10"
            >
              <div className="bg-emerald-500 p-2 rounded-xl">
                <PiggyBank size={20} />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">{notification.message}</p>
                <p className="text-xs text-slate-400">Hai completato l'obiettivo: {notification.goalName}</p>
              </div>
              <button 
                onClick={() => setNotifications(prev => prev.filter(n => n.id !== notification.id))}
                className="text-slate-500 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-500 p-2 rounded-xl text-white">
              <PiggyBank size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">SalvaSubito</h1>
          </div>
          <button 
            onClick={() => setIsNewGoalModalOpen(true)}
            className="bg-slate-900 text-white px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 hover:bg-slate-800 transition-colors"
          >
            <Plus size={18} />
            Nuovo Obiettivo
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Summary Card */}
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 overflow-hidden relative">
          <div className="relative z-10">
            <p className="text-slate-500 text-sm font-medium uppercase tracking-wider">Risparmio Totale</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-bold">€{totalSaved.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
              <span className="text-slate-400 text-sm">su €{totalTarget.toLocaleString('it-IT')}</span>
            </div>
            
            <div className="mt-6">
              <div className="flex justify-between text-xs font-bold text-slate-400 mb-2 uppercase tracking-tighter">
                <span>Progresso Complessivo</span>
                <span>{overallProgress.toFixed(1)}%</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, overallProgress)}%` }}
                  className="h-full bg-emerald-500 rounded-full"
                />
              </div>
            </div>
          </div>
          {/* Decorative background element */}
          <div className="absolute -right-10 -bottom-10 text-slate-50 opacity-50 pointer-events-none">
            <TrendingUp size={200} />
          </div>
        </section>

        {/* Goals List */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Target size={20} className="text-slate-400" />
              {showArchived ? 'Obiettivi Archiviati' : 'I Tuoi Obiettivi'}
            </h2>
            <button 
              onClick={() => setShowArchived(!showArchived)}
              className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 hover:text-slate-600 transition-colors"
            >
              {showArchived ? <Eye size={14} /> : <EyeOff size={14} />}
              {showArchived ? 'Mostra Attivi' : 'Mostra Archiviati'}
            </button>
          </div>
          
          <div className="grid gap-4">
            <AnimatePresence mode="popLayout">
              {goals.filter(g => !!g.isArchived === showArchived).length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12 bg-white rounded-3xl border-2 border-dashed border-slate-200"
                >
                  <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                    <Wallet size={32} />
                  </div>
                  <p className="text-slate-500">
                    {showArchived ? 'Nessun obiettivo archiviato.' : 'Non hai ancora impostato alcun obiettivo.'}
                  </p>
                  {!showArchived && (
                    <button 
                      onClick={() => setIsNewGoalModalOpen(true)}
                      className="mt-4 text-emerald-600 font-semibold hover:underline"
                    >
                      Inizia ora
                    </button>
                  )}
                </motion.div>
              ) : (
                goals
                  .filter(g => !!g.isArchived === showArchived)
                  .map((goal) => {
                  const progress = (goal.currentAmount / goal.targetAmount) * 100;
                  
                  // Calculate daily savings
                  const start = new Date(goal.startDate).getTime();
                  const now = new Date().getTime();
                  const diffTime = Math.max(0, now - start);
                  const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                  const dailySavings = goal.currentAmount / diffDays;

                  return (
                    <motion.div
                      key={goal.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 group"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${goal.color}`} />
                          <div>
                            <h3 className="font-bold text-lg leading-tight">{goal.name}</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Inizio: {new Date(goal.startDate).toLocaleDateString('it-IT')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => handleEditClick(goal)}
                            className="text-slate-300 hover:text-blue-500 transition-colors p-1"
                            title="Modifica"
                          >
                            <Edit3 size={18} />
                          </button>
                          <button 
                            onClick={() => handleArchiveToggle(goal.id)}
                            className="text-slate-300 hover:text-amber-500 transition-colors p-1"
                            title={goal.isArchived ? "Ripristina" : "Archivia"}
                          >
                            {goal.isArchived ? <RotateCcw size={18} /> : <Archive size={18} />}
                          </button>
                          <button 
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="text-slate-300 hover:text-rose-500 transition-colors p-1"
                            title="Elimina"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <span className="text-2xl font-bold">€{goal.currentAmount.toLocaleString('it-IT')}</span>
                          <span className="text-slate-400 text-sm ml-1">/ €{goal.targetAmount.toLocaleString('it-IT')}</span>
                        </div>
                        <span className={`text-sm font-bold ${progress >= 100 ? 'text-emerald-500' : 'text-slate-400'}`}>
                          {progress.toFixed(0)}%
                        </span>
                      </div>

                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, progress)}%` }}
                          className={`h-full ${goal.color} rounded-full`}
                        />
                      </div>

                      <div className="bg-slate-50 rounded-2xl p-3 mb-6 flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Risparmio giornaliero</span>
                        <span className="font-bold text-emerald-600">€{dailySavings.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>

                      <div className="flex gap-2">
                        <button 
                          onClick={() => openTransactionModal(goal, 'deposit')}
                          className="flex-1 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 py-3 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                        >
                          <PlusCircle size={18} />
                          Aggiungi
                        </button>
                        <button 
                          onClick={() => openTransactionModal(goal, 'withdrawal')}
                          className="flex-1 bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 py-3 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                        >
                          <MinusCircle size={18} />
                          Preleva
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* New Goal Modal */}
      <AnimatePresence>
        {isNewGoalModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNewGoalModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] p-8 relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">{editingGoal ? 'Modifica Obiettivo' : 'Nuovo Obiettivo'}</h2>
                <button 
                  onClick={() => {
                    setIsNewGoalModalOpen(false);
                    setEditingGoal(null);
                    setNewName('');
                    setNewTarget('');
                  }} 
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddGoal} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Nome Obiettivo</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Es: Vacanze, Nuova Auto..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Cifra Target (€)</label>
                  <input 
                    type="number" 
                    required
                    placeholder="0.00"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Data di Inizio</label>
                  <input 
                    type="date" 
                    required
                    value={newStartDate}
                    onChange={(e) => setNewStartDate(e.target.value)}
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1 text-center block">Colore</label>
                  <div className="flex justify-center gap-3">
                    {COLORS.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewColor(color)}
                        className={`w-8 h-8 rounded-full ${color} transition-transform ${newColor === color ? 'scale-125 ring-4 ring-slate-100' : 'opacity-60 hover:opacity-100'}`}
                      />
                    ))}
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-200 hover:bg-emerald-600 transition-all active:scale-95"
                >
                  {editingGoal ? 'Salva Modifiche' : 'Crea Obiettivo'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Transaction Modal */}
      <AnimatePresence>
        {isTransactionModalOpen && selectedGoal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTransactionModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] p-8 relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold">{transactionType === 'deposit' ? 'Aggiungi Risparmi' : 'Preleva Fondi'}</h2>
                  <p className="text-slate-500 text-sm">Per: {selectedGoal.name}</p>
                </div>
                <button onClick={() => setIsTransactionModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleTransaction} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Importo (€)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    autoFocus
                    placeholder="0.00"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full bg-slate-50 border-none rounded-2xl p-6 text-3xl font-bold text-center focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  />
                </div>

                <button 
                  type="submit"
                  className={`w-full ${transactionType === 'deposit' ? 'bg-emerald-500 shadow-emerald-200' : 'bg-rose-500 shadow-rose-200'} text-white py-4 rounded-2xl font-bold text-lg shadow-lg hover:opacity-90 transition-all active:scale-95`}
                >
                  Conferma {transactionType === 'deposit' ? 'Deposito' : 'Prelievo'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
