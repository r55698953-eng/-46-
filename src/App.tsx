import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, 
  CheckCircle2, 
  Circle, 
  Menu, 
  X, 
  Timer, 
  Calendar, 
  Zap, 
  Trophy, 
  ArrowRight,
  Save,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

// --- Types ---

type Screen = 'welcome' | 'goals' | 'reflection' | 'stuck' | 'progress' | 'settings';

interface Goal {
  id: string;
  text: string;
  completed: boolean;
}

interface DayData {
  date: string;
  completed: boolean;
  reflection?: {
    done: string;
    plans: string;
  };
  goalsCompleted: number;
}

interface AppState {
  name: string;
  streak: number;
  morningRoutine: boolean;
  goals: Goal[];
  history: DayData[];
  lastActiveDate: string;
  marchGoal: string;
}

// --- Constants ---

const MOTIVATIONAL_QUOTES = [
  "Сегодня не про успех. Сегодня про шаг.",
  "Сомнение — роскошь. Действие — необходимость.",
  "Ты пиздец, если не действуешь.",
  "Дисциплина — это решение делать то, чего очень не хочется делать, чтобы достичь того, чего очень хочется достичь.",
  "Не жди идеального момента. Бери момент и делай его идеальным.",
  "Боль временна. Триумф вечен."
];

const MICRO_ACTIONS = [
  "Сделай 10 приседаний прямо сейчас.",
  "Выпей стакан воды и глубоко вдохни.",
  "Напиши одно предложение по своей задаче.",
  "Убери телефон на 5 минут.",
  "Просто открой файл/программу, ничего не делай."
];

const DEFAULT_GOALS: Goal[] = [
  { id: '1', text: 'Сделать главную задачу дня', completed: false },
  { id: '2', text: 'Прочитать 10 страниц', completed: false },
  { id: '3', text: 'Спорт / Активность', completed: false },
];

const INITIAL_STATE: AppState = {
  name: 'Роман',
  streak: 0,
  morningRoutine: false,
  goals: DEFAULT_GOALS,
  history: [],
  lastActiveDate: new Date().toISOString().split('T')[0],
  marchGoal: '',
};

// --- Components ---

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('march_sprint_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Merge with INITIAL_STATE to ensure new fields (like marchGoal) are present
        return { ...INITIAL_STATE, ...parsed };
      } catch (e) {
        console.error("Failed to parse saved state", e);
        return INITIAL_STATE;
      }
    }
    return INITIAL_STATE;
  });

  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  // const [quote, setQuote] = useState(MOTIVATIONAL_QUOTES[0]); // Quote removed as per request

  // Timer State
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [timerMode, setTimerMode] = useState<'pomodoro' | 'short'>('pomodoro');

  useEffect(() => {
    localStorage.setItem('march_sprint_data', JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    // setQuote(MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]);
    
    // Check if new day
    const today = new Date().toISOString().split('T')[0];
    if (state.lastActiveDate !== today) {
      setState(prev => ({
        ...prev,
        lastActiveDate: today,
        morningRoutine: false,
        goals: prev.goals.map(g => ({ ...g, completed: false }))
      }));
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0) {
      setTimerActive(false);
      // Play sound or vibrate
      if (window.navigator.vibrate) window.navigator.vibrate([200, 100, 200]);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const toggleGoal = (id: string) => {
    setState(prev => ({
      ...prev,
      goals: prev.goals.map(g => {
        if (g.id === id) {
          const newCompleted = !g.completed;
          if (newCompleted) triggerConfetti();
          return { ...g, completed: newCompleted };
        }
        return g;
      })
    }));
  };

  const addGoal = (text: string) => {
    const newGoal: Goal = {
      id: Date.now().toString(),
      text,
      completed: false
    };
    setState(prev => ({ ...prev, goals: [...prev.goals, newGoal] }));
  };

  const deleteGoal = (id: string) => {
    if (confirm('Удалить эту цель?')) {
      setState(prev => ({ ...prev, goals: prev.goals.filter(g => g.id !== id) }));
    }
  };

  const updateMarchGoal = (text: string) => {
    setState(prev => ({ ...prev, marchGoal: text }));
  };

  const toggleRoutine = () => {
    const newVal = !state.morningRoutine;
    setState(prev => ({ ...prev, morningRoutine: newVal }));
    if (newVal) triggerConfetti();
  };

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2000);
  };

  const finishDay = () => {
    setCurrentScreen('reflection');
  };

  const saveReflection = (done: string, plans: string) => {
    const today = new Date().toISOString().split('T')[0];
    const completedGoalsCount = state.goals.filter(g => g.completed).length;
    
    setState(prev => {
      const existingDayIndex = prev.history.findIndex(h => h.date === today);
      const newHistory = [...prev.history];
      
      const dayData: DayData = {
        date: today,
        completed: true,
        reflection: { done, plans },
        goalsCompleted: completedGoalsCount
      };

      if (existingDayIndex >= 0) {
        newHistory[existingDayIndex] = dayData;
      } else {
        newHistory.push(dayData);
      }

      // Calculate streak
      // Simplified streak logic for demo
      const newStreak = prev.streak + 1;

      return {
        ...prev,
        history: newHistory,
        streak: newStreak
      };
    });
    setCurrentScreen('progress');
  };

  const startTimer = (mode: 'pomodoro' | 'short') => {
    setTimerMode(mode);
    setTimeLeft(mode === 'pomodoro' ? 25 * 60 : 5 * 60);
    setTimerActive(true);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden font-sans text-slate-800 selection:bg-orange-200">
      {/* Dynamic Background */}
      <div className="fixed inset-0 z-[-1] bg-gradient-to-br from-orange-50 via-white to-red-50" />
      <div className="fixed top-[-20%] left-[-10%] w-[500px] h-[500px] bg-orange-200/30 rounded-full blur-[100px] animate-float" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[400px] h-[400px] bg-red-200/20 rounded-full blur-[80px] animate-float" style={{ animationDelay: '2s' }} />

      {/* Confetti Effect (Simple CSS implementation for performance) */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center overflow-hidden">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: 0, x: 0, opacity: 1, scale: 0 }}
              animate={{ 
                y: Math.random() * -500 - 100, 
                x: (Math.random() - 0.5) * 400, 
                opacity: 0, 
                scale: Math.random() * 1.5 + 0.5,
                rotate: Math.random() * 360
              }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="absolute w-3 h-3 rounded-full"
              style={{ 
                backgroundColor: ['#FF9A9E', '#FECFEF', '#F6D365', '#FDA085'][Math.floor(Math.random() * 4)] 
              }}
            />
          ))}
        </div>
      )}

      {/* Header / Menu Button */}
      <div className="fixed top-0 left-0 right-0 z-40 p-4 flex justify-between items-center glass border-b-0 rounded-b-2xl mx-2 mt-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-400 to-red-400 flex items-center justify-center text-white font-bold text-xs shadow-lg shadow-orange-200">
            {state.name[0]}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Март Спринт</span>
            <div className="flex items-center gap-1">
              <Flame size={14} className="text-orange-500 fill-orange-500" />
              <span className="text-sm font-bold text-slate-800">{state.streak} дней</span>
            </div>
          </div>
        </div>
        <button 
          onClick={() => setIsMenuOpen(true)}
          className="p-2 rounded-full hover:bg-black/5 active:scale-95 transition-all"
        >
          <Menu size={24} className="text-slate-700" />
        </button>
      </div>

      {/* Main Content Area */}
      <main className="pt-24 pb-safe px-4 h-full overflow-y-auto">
        <AnimatePresence mode="wait">
          {currentScreen === 'welcome' && (
            <motion.div 
              key="welcome"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full"
            >
              <WelcomeScreen 
                name={state.name} 
                marchGoal={state.marchGoal} 
                onUpdateGoal={updateMarchGoal}
                onStart={() => setCurrentScreen('goals')} 
              />
            </motion.div>
          )}
          {currentScreen === 'goals' && (
            <motion.div 
              key="goals"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-full"
            >
              <GoalsScreen 
                goals={state.goals} 
                toggleGoal={toggleGoal} 
                addGoal={addGoal}
                deleteGoal={deleteGoal}
                morningRoutine={state.morningRoutine}
                toggleRoutine={toggleRoutine}
                onFinish={finishDay}
                onPomodoro={() => setCurrentScreen('stuck')} 
              />
            </motion.div>
          )}
          {currentScreen === 'reflection' && (
            <motion.div 
              key="reflection"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="h-full"
            >
              <ReflectionScreen onSave={saveReflection} />
            </motion.div>
          )}
          {currentScreen === 'stuck' && (
            <motion.div 
              key="stuck"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="h-full"
            >
              <StuckScreen 
                timeLeft={timeLeft} 
                timerActive={timerActive} 
                startTimer={startTimer} 
                formatTime={formatTime}
                onBack={() => setCurrentScreen('goals')}
              />
            </motion.div>
          )}
          {currentScreen === 'progress' && (
            <motion.div 
              key="progress"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full"
            >
              <ProgressScreen history={state.history} streak={state.streak} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation Menu Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-3/4 max-w-xs glass z-50 p-6 flex flex-col shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-xl font-bold italic text-slate-800">Меню</h2>
                <button onClick={() => setIsMenuOpen(false)} className="p-2 rounded-full hover:bg-black/5">
                  <X size={24} />
                </button>
              </div>
              
              <nav className="flex flex-col gap-4">
                <MenuButton icon={<Zap />} label="Главная" onClick={() => { setCurrentScreen('welcome'); setIsMenuOpen(false); }} />
                <MenuButton icon={<CheckCircle2 />} label="Цели дня" onClick={() => { setCurrentScreen('goals'); setIsMenuOpen(false); }} />
                <MenuButton icon={<Trophy />} label="Прогресс" onClick={() => { setCurrentScreen('progress'); setIsMenuOpen(false); }} />
                <MenuButton icon={<Timer />} label="Pomodoro / Лень" onClick={() => { setCurrentScreen('stuck'); setIsMenuOpen(false); }} />
                <MenuButton icon={<RefreshCw />} label="Сброс данных" onClick={() => { 
                  if(confirm('Сбросить весь прогресс?')) {
                    setState(INITIAL_STATE);
                    setIsMenuOpen(false);
                    setCurrentScreen('welcome');
                  }
                }} danger />
              </nav>

              <div className="mt-auto">
                <p className="text-xs text-center text-slate-400">March Sprint v1.0</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-Screens ---

function WelcomeScreen({ name, marchGoal, onUpdateGoal, onStart }: { name: string, marchGoal: string, onUpdateGoal: (t: string) => void, onStart: () => void }) {
  const [isEditing, setIsEditing] = useState(!marchGoal);
  const [tempGoal, setTempGoal] = useState(marchGoal || '');

  const handleSave = () => {
    if (tempGoal?.trim()) {
      onUpdateGoal(tempGoal);
      setIsEditing(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-8">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          Привет, <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-500 italic">{name}</span>
        </h1>
        <p className="text-lg text-slate-500 font-medium">Мартовский спринт</p>
      </div>

      <div className="glass p-6 rounded-2xl max-w-xs w-full shadow-sm border-white/50 relative">
        <h3 className="text-xs font-bold uppercase text-slate-400 tracking-widest mb-3">Главная цель на Март</h3>
        
        {isEditing ? (
          <div className="space-y-3">
            <textarea
              value={tempGoal}
              onChange={(e) => setTempGoal(e.target.value)}
              placeholder="Напиши свою главную цель..."
              className="w-full bg-white/50 rounded-xl p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-200 resize-none h-20"
            />
            <button 
              onClick={handleSave}
              disabled={!tempGoal?.trim()}
              className="w-full bg-slate-800 text-white py-2 rounded-xl text-sm font-medium disabled:opacity-50"
            >
              Сохранить цель
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-lg font-medium text-slate-800 italic leading-relaxed">"{marchGoal}"</p>
            <div className="flex gap-2 justify-center">
              <button 
                onClick={() => setIsEditing(true)}
                className="text-xs font-semibold text-slate-400 hover:text-orange-500 transition-colors px-3 py-1 rounded-full border border-slate-200"
              >
                Изменить
              </button>
              <button 
                onClick={onStart}
                className="text-xs font-semibold text-green-600 hover:text-green-700 transition-colors px-3 py-1 rounded-full bg-green-50 border border-green-100"
              >
                Оставить
              </button>
            </div>
          </div>
        )}
      </div>

      {!isEditing && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
          onClick={onStart}
          className="w-full max-w-xs bg-slate-900 text-white py-4 rounded-2xl font-semibold shadow-xl shadow-slate-200 flex items-center justify-center gap-2"
        >
          Начать день <ArrowRight size={18} />
        </motion.button>
      )}
    </div>
  );
}

function GoalsScreen({ goals, toggleGoal, addGoal, deleteGoal, morningRoutine, toggleRoutine, onFinish, onPomodoro }: any) {
  const [newGoalText, setNewGoalText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = () => {
    if (newGoalText.trim()) {
      addGoal(newGoalText);
      setNewGoalText('');
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex justify-between items-end">
        <h2 className="text-2xl font-bold italic text-slate-800">Цели на сегодня</h2>
        <button onClick={onPomodoro} className="p-2 bg-orange-100 text-orange-600 rounded-full hover:bg-orange-200 transition-colors">
          <Timer size={20} />
        </button>
      </div>

      {/* Routine Card */}
      <div 
        onClick={toggleRoutine}
        className={`p-4 rounded-2xl border transition-all duration-300 flex items-center gap-4 cursor-pointer ${
          morningRoutine 
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 shadow-sm' 
            : 'glass border-white/40'
        }`}
      >
        <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-colors ${
          morningRoutine ? 'bg-green-500 border-green-500' : 'border-slate-300'
        }`}>
          {morningRoutine && <CheckCircle2 size={14} className="text-white" />}
        </div>
        <span className={`font-medium ${morningRoutine ? 'text-green-800 line-through opacity-70' : 'text-slate-700'}`}>
          Утренняя рутина / Зарядка
        </span>
      </div>

      {/* Goals List */}
      <div className="space-y-3">
        {goals.map((goal: Goal) => (
          <motion.div
            layout
            key={goal.id}
            className={`p-5 rounded-2xl border transition-all duration-300 flex items-center gap-4 relative overflow-hidden group ${
              goal.completed 
                ? 'bg-white/80 border-orange-200 shadow-sm' 
                : 'glass border-white/40 hover:border-orange-200/50'
            }`}
          >
            {goal.completed && (
              <motion.div 
                layoutId={`glow-${goal.id}`}
                className="absolute inset-0 bg-gradient-to-r from-orange-100/50 to-transparent pointer-events-none" 
              />
            )}
            
            <div 
              onClick={() => toggleGoal(goal.id)}
              className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-colors z-10 cursor-pointer ${
              goal.completed ? 'bg-orange-500 border-orange-500' : 'border-slate-300 group-hover:border-orange-300'
            }`}>
              {goal.completed && <CheckCircle2 size={14} className="text-white" />}
            </div>
            
            <div className="flex-1 z-10 cursor-pointer" onClick={() => toggleGoal(goal.id)}>
              <span className={`font-medium text-lg transition-all ${
                goal.completed ? 'text-slate-400 line-through' : 'text-slate-800'
              }`}>
                {goal.text}
              </span>
            </div>

            {goal.completed ? (
              <motion.div 
                initial={{ scale: 0 }} 
                animate={{ scale: 1 }} 
                className="text-orange-500 z-10"
              >
                <Flame size={20} className="fill-orange-500" />
              </motion.div>
            ) : (
              <button 
                onClick={(e) => { e.stopPropagation(); deleteGoal(goal.id); }}
                className="text-slate-300 hover:text-red-400 transition-colors p-1"
              >
                <X size={16} />
              </button>
            )}
          </motion.div>
        ))}

        {/* Add Goal Input */}
        {isAdding ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-2 glass rounded-2xl flex gap-2 items-center"
          >
            <input
              autoFocus
              type="text"
              value={newGoalText}
              onChange={(e) => setNewGoalText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder="Новая цель..."
              className="flex-1 bg-transparent px-3 py-2 text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <button 
              onClick={handleAdd}
              className="bg-slate-900 text-white p-2 rounded-xl"
            >
              <ArrowRight size={18} />
            </button>
          </motion.div>
        ) : (
          <button 
            onClick={() => setIsAdding(true)}
            className="w-full py-3 border-2 border-dashed border-slate-300 rounded-2xl text-slate-400 font-medium hover:border-orange-300 hover:text-orange-500 transition-all flex items-center justify-center gap-2"
          >
            + Добавить цель
          </button>
        )}
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.95 }}
        onClick={onFinish}
        className="w-full bg-slate-900 text-white py-4 rounded-2xl font-semibold shadow-xl shadow-slate-200 mt-8"
      >
        День засчитан
      </motion.button>
    </div>
  );
}

function ReflectionScreen({ onSave }: { onSave: (d: string, p: string) => void }) {
  const [done, setDone] = useState('');
  const [plans, setPlans] = useState('');

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold italic text-slate-800">Рефлексия</h2>
      
      <div className="space-y-4">
        <div className="glass p-4 rounded-2xl">
          <label className="block text-sm font-medium text-slate-500 mb-2">Что сделал сегодня?</label>
          <textarea 
            value={done}
            onChange={(e) => setDone(e.target.value)}
            className="w-full bg-transparent border-none focus:ring-0 text-slate-800 placeholder:text-slate-400 resize-none h-24"
            placeholder="Главные победы..."
          />
        </div>

        <div className="glass p-4 rounded-2xl">
          <label className="block text-sm font-medium text-slate-500 mb-2">Цели на завтра</label>
          <textarea 
            value={plans}
            onChange={(e) => setPlans(e.target.value)}
            className="w-full bg-transparent border-none focus:ring-0 text-slate-800 placeholder:text-slate-400 resize-none h-24"
            placeholder="Фокус на..."
          />
        </div>
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => onSave(done, plans)}
        className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white py-4 rounded-2xl font-semibold shadow-lg shadow-orange-200 flex items-center justify-center gap-2"
      >
        <Save size={18} />
        Сохранить и Завершить
      </motion.button>
    </div>
  );
}

function StuckScreen({ timeLeft, timerActive, startTimer, formatTime, onBack }: any) {
  const [shamed, setShamed] = useState(false);

  const handleLazy = () => {
    setShamed(true);
    if (window.navigator.vibrate) window.navigator.vibrate(500);
  };

  return (
    <div className={`space-y-8 text-center ${shamed ? 'animate-shake' : ''}`}>
      <div className="flex justify-start">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-sm">
          <ArrowRight className="rotate-180" size={14} /> Назад
        </button>
      </div>

      {!shamed ? (
        <>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-800">Мне лень / Я застрял</h2>
            <p className="text-slate-500">Ты на день себя отдаляешь от прогресса. Времени нет.</p>
          </div>

          <div className="glass p-6 rounded-3xl flex flex-col items-center justify-center space-y-4 border-orange-100">
            <div className="text-5xl font-mono font-bold text-slate-800 tracking-tighter">
              {formatTime(timeLeft)}
            </div>
            <div className="flex gap-2 w-full">
              <button 
                onClick={() => startTimer('pomodoro')}
                className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all ${timerActive ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-600'}`}
              >
                25 мин
              </button>
              <button 
                onClick={() => startTimer('short')}
                className="flex-1 py-3 rounded-xl text-sm font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                5 мин
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold uppercase text-slate-400 tracking-widest">Микро-действие</p>
            <div className="glass p-4 rounded-2xl border-l-4 border-orange-400 text-left">
              <p className="text-slate-700 font-medium">
                {MICRO_ACTIONS[Math.floor(Math.random() * MICRO_ACTIONS.length)]}
              </p>
            </div>
          </div>

          <button 
            onClick={handleLazy}
            className="w-full py-4 text-red-400 font-medium hover:text-red-500 transition-colors text-sm"
          >
            Я всё равно не буду делать (Сдаться)
          </button>
        </>
      ) : (
        <div className="space-y-6 py-10">
          <AlertCircle size={64} className="mx-auto text-red-500" />
          <h2 className="text-3xl font-bold text-red-600 leading-tight">
            Ты пиздец, неудачник.
          </h2>
          <p className="text-slate-600 px-4">
            Сам себя разочаровываешь. Никто за тебя твою жизнь не построит. <br/>
            <span className="font-bold text-slate-900 block mt-4">ДЕЙСТВУЙ!</span>
          </p>
          <button 
            onClick={() => setShamed(false)}
            className="bg-slate-900 text-white px-8 py-3 rounded-full font-bold shadow-lg"
          >
            Я понял. Я сделаю.
          </button>
        </div>
      )}
    </div>
  );
}

function ProgressScreen({ history, streak }: { history: DayData[], streak: number }) {
  // Generate calendar days for March (assuming 31 days)
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold italic text-slate-800">Прогресс Марта</h2>
        <div className="inline-flex items-center gap-2 bg-orange-100 px-4 py-1 rounded-full text-orange-600 font-bold text-sm">
          <Flame size={16} className="fill-orange-600" />
          Серия: {streak} дней
        </div>
      </div>

      <div className="glass p-6 rounded-3xl">
        <div className="grid grid-cols-7 gap-2">
          {days.map(day => {
            // Mock logic to check if day is completed based on history
            // In a real app, match dates properly. Here we just simulate.
            const isCompleted = history.length >= day; 
            
            return (
              <div key={day} className="flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                  isCompleted 
                    ? 'bg-gradient-to-tr from-orange-400 to-red-500 text-white shadow-md shadow-orange-200' 
                    : 'bg-slate-100 text-slate-400'
                }`}>
                  {isCompleted ? <Flame size={14} className="fill-white" /> : day}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-slate-700 px-2">История</h3>
        {history.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-4">Пока пусто. Начни сегодня!</p>
        ) : (
          history.slice().reverse().map((day, idx) => (
            <div key={idx} className="glass p-4 rounded-2xl flex justify-between items-center">
              <div>
                <p className="text-xs text-slate-400">{day.date}</p>
                <p className="font-medium text-slate-800 line-clamp-1">{day.reflection?.done || "День завершен"}</p>
              </div>
              <div className="flex gap-1">
                {[...Array(day.goalsCompleted || 0)].map((_, i) => (
                  <div key={i} className="w-2 h-2 rounded-full bg-orange-400" />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function MenuButton({ icon, label, onClick, danger }: any) {
  return (
    <button 
      onClick={onClick}
      className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all ${
        danger 
          ? 'bg-red-50 text-red-500 hover:bg-red-100' 
          : 'hover:bg-white/50 text-slate-700'
      }`}
    >
      <div className={`${danger ? 'text-red-500' : 'text-slate-900'}`}>{icon}</div>
      <span className="font-medium text-lg">{label}</span>
    </button>
  );
}
