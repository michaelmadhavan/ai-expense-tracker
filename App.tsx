
import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { marked } from 'marked';
import { Expense, Goal, Category } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { categorizeExpense, getSpendingInsights } from './services/geminiService';
import { Card, Modal, Button, Input, Select } from './components/ui';
import { PlusIcon, PencilIcon, TrashIcon, ChartPieIcon, SparklesIcon } from './components/Icons';

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Food', color: '#8884d8' },
  { id: '2', name: 'Transport', color: '#82ca9d' },
  { id: '3', name: 'Shopping', color: '#ffc658' },
  { id: '4', name: 'Bills', color: '#ff8042' },
  { id: '5', name: 'Entertainment', color: '#0088fe' },
  { id: '6', name: 'Health', color: '#00c49f' },
  { id: '7', name: 'Other', color: '#ffbb28' },
];


// --- Helper Components ---

interface ExpenseFormProps {
  onSubmit: (expense: Omit<Expense, 'id'>) => void;
  onClose: () => void;
  expenseToEdit?: Expense | null;
  categories: Category[];
}

const ExpenseForm: React.FC<ExpenseFormProps> = ({ onSubmit, onClose, expenseToEdit, categories }) => {
  const [amount, setAmount] = useState(expenseToEdit?.amount.toString() || '');
  const [category, setCategory] = useState<string>(expenseToEdit?.category || 'Other');
  const [date, setDate] = useState(expenseToEdit?.date ? expenseToEdit.date.split('T')[0] : new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState(expenseToEdit?.notes || '');
  const [isCategorizing, setIsCategorizing] = useState(false);

  const handleNotesBlur = async () => {
    if (notes && !expenseToEdit) {
      setIsCategorizing(true);
      const suggestedCategory = await categorizeExpense(notes, categories);
      setCategory(suggestedCategory);
      setIsCategorizing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category || !date) return;
    onSubmit({ amount: parseFloat(amount), category, date: new Date(date).toISOString(), notes });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-300">Amount</label>
        <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="100.00" required />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-300">Notes</label>
        <Input type="text" value={notes} onChange={e => setNotes(e.target.value)} onBlur={handleNotesBlur} placeholder="e.g., Coffee with Jane" required />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-300">Category</label>
        <div className="flex items-center space-x-2">
            <Select value={category} onChange={e => setCategory(e.target.value)} required disabled={isCategorizing}>
              {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
            </Select>
            {isCategorizing && <SparklesIcon className="w-5 h-5 text-primary animate-pulse" />}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-300">Date</label>
        <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
      </div>
      <div className="flex justify-end space-x-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">{expenseToEdit ? 'Save Changes' : 'Add Expense'}</Button>
      </div>
    </form>
  );
};

interface GoalFormProps {
  onSubmit: (goal: Omit<Goal, 'id' | 'savedAmount'> & { savedAmount?: number }) => void;
  onClose: () => void;
  goalToEdit?: Goal | null;
}

const GoalForm: React.FC<GoalFormProps> = ({ onSubmit, onClose, goalToEdit }) => {
    const [name, setName] = useState(goalToEdit?.name || '');
    const [targetAmount, setTargetAmount] = useState(goalToEdit?.targetAmount.toString() || '');
    const [savedAmount, setSavedAmount] = useState(goalToEdit?.savedAmount.toString() || '0');
    const [deadline, setDeadline] = useState(goalToEdit?.deadline ? goalToEdit.deadline.split('T')[0] : new Date().toISOString().split('T')[0]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit({ 
            name, 
            targetAmount: parseFloat(targetAmount), 
            savedAmount: parseFloat(savedAmount), 
            deadline: new Date(deadline).toISOString() 
        });
    };
    
    return (
         <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-300">Goal Name</label>
                <Input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., New Laptop" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-300">Target Amount</label>
                <Input type="number" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} placeholder="50000" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-300">Already Saved</label>
                <Input type="number" value={savedAmount} onChange={e => setSavedAmount(e.target.value)} placeholder="5000" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-300">Deadline</label>
                <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} required />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit">{goalToEdit ? 'Save Changes' : 'Add Goal'}</Button>
            </div>
        </form>
    );
};

interface AddMoneyFormProps {
  onSubmit: (amount: number) => void;
  onClose: () => void;
  goalName: string;
}

const AddMoneyForm: React.FC<AddMoneyFormProps> = ({ onSubmit, onClose, goalName }) => {
    const [amount, setAmount] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const parsedAmount = parseFloat(amount);
        if (parsedAmount > 0) {
            onSubmit(parsedAmount);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-gray-300">How much do you want to add to your goal "{goalName}"?</p>
            <div>
                <label htmlFor="add-amount" className="block text-sm font-medium text-gray-300">Amount</label>
                <Input id="add-amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="1000" required autoFocus />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit">Add Money</Button>
            </div>
        </form>
    );
};

interface CategoryManagerProps {
  categories: Category[];
  onAddCategory: (category: Omit<Category, 'id'>) => boolean;
  onDeleteCategory: (id: string) => void;
}

const CategoryManager: React.FC<CategoryManagerProps> = ({ categories, onAddCategory, onDeleteCategory }) => {
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newCategoryColor, setNewCategoryColor] = useState('#4f46e5');

    const handleAddSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const success = onAddCategory({ name: newCategoryName, color: newCategoryColor });
        if (success) {
            setNewCategoryName('');
            setNewCategoryColor('#4f46e5');
        }
    };

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Existing Categories</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                {categories.map(cat => (
                    <div key={cat.id} className="flex items-center justify-between bg-background p-2 rounded-md">
                        <div className="flex items-center gap-3">
                            <div className="w-5 h-5 rounded-full border border-gray-500" style={{ backgroundColor: cat.color }}></div>
                            <span>{cat.name}</span>
                        </div>
                        <Button variant="danger" size="sm" onClick={() => onDeleteCategory(cat.id)} disabled={cat.name === 'Other'} title={`Delete ${cat.name}`}>
                            <TrashIcon className="w-4 h-4" />
                        </Button>
                    </div>
                ))}
            </div>
            <hr className="border-gray-600" />
            <h3 className="text-lg font-semibold text-white">Add New Category</h3>
            <form onSubmit={handleAddSubmit} className="space-y-3">
                 <div>
                    <label className="block text-sm font-medium text-gray-300">Category Name</label>
                    <Input type="text" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="e.g., Groceries" required />
                </div>
                 <div className="flex items-center gap-4">
                    <label className="block text-sm font-medium text-gray-300">Color</label>
                    <Input type="color" value={newCategoryColor} onChange={e => setNewCategoryColor(e.target.value)} className="p-1 h-10 w-16 bg-gray-800 rounded" />
                </div>
                <div className="flex justify-end">
                    <Button type="submit">Add Category</Button>
                </div>
            </form>
        </div>
    );
};


// --- Main App Component ---

const App: React.FC = () => {
  const [expenses, setExpenses] = useLocalStorage<Expense[]>('expenses', []);
  const [goals, setGoals] = useLocalStorage<Goal[]>('goals', []);
  const [categories, setCategories] = useLocalStorage<Category[]>('categories', DEFAULT_CATEGORIES);
  
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isAddMoneyModalOpen, setIsAddMoneyModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [goalToEdit, setGoalToEdit] = useState<Goal | null>(null);
  const [goalToAddMoney, setGoalToAddMoney] = useState<Goal | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationGoalName, setCelebrationGoalName] = useState<string | null>(null);
  
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [insights, setInsights] = useState('');
  const [isFetchingInsights, setIsFetchingInsights] = useState(false);

  const handleAddExpense = (expense: Omit<Expense, 'id'>) => {
    setExpenses([...expenses, { ...expense, id: crypto.randomUUID() }]);
    setIsExpenseModalOpen(false);
  };

  const handleEditExpense = (updatedExpense: Omit<Expense, 'id'>) => {
    setExpenses(expenses.map(exp => exp.id === expenseToEdit?.id ? { ...updatedExpense, id: expenseToEdit.id } : exp));
    setExpenseToEdit(null);
    setIsExpenseModalOpen(false);
  };
  
  const handleDeleteExpense = (id: string) => {
    setExpenses(expenses.filter(exp => exp.id !== id));
  };
  
  const openEditExpenseModal = (expense: Expense) => {
    setExpenseToEdit(expense);
    setIsExpenseModalOpen(true);
  };

  const handleAddGoal = (goal: Omit<Goal, 'id'>) => {
    setGoals([...goals, { ...goal, id: crypto.randomUUID() }]);
    setIsGoalModalOpen(false);
  };

  const handleEditGoal = (updatedGoal: Omit<Goal, 'id'>) => {
    setGoals(goals.map(g => g.id === goalToEdit?.id ? { ...updatedGoal, id: goalToEdit.id } : g));
    setGoalToEdit(null);
    setIsGoalModalOpen(false);
  };
  
  const handleDeleteGoal = (id: string) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  const openEditGoalModal = (goal: Goal) => {
    setGoalToEdit(goal);
    setIsGoalModalOpen(true);
  };

  const openAddMoneyModal = (goal: Goal) => {
    setGoalToAddMoney(goal);
    setIsAddMoneyModalOpen(true);
  };

  const handleAddMoneyToGoal = (amount: number) => {
    if (!goalToAddMoney) return;
    // detect previous saved amount and compute new saved amount
    setGoals(goals.map(g => {
      if (g.id !== goalToAddMoney.id) return g;
      const oldSaved = g.savedAmount;
      const newSaved = Math.min(g.targetAmount, g.savedAmount + amount);
      // if this addition completes the goal, trigger celebration
      if (oldSaved < g.targetAmount && newSaved >= g.targetAmount) {
        setCelebrationGoalName(g.name);
        setShowCelebration(true);
        // auto-hide after a few seconds
        setTimeout(() => {
          setShowCelebration(false);
          setCelebrationGoalName(null);
        }, 4500);
      }
      return { ...g, savedAmount: newSaved };
    }));
    setIsAddMoneyModalOpen(false);
    setGoalToAddMoney(null);
  };

  const handleAddCategory = (newCategory: Omit<Category, 'id'>): boolean => {
      if (newCategory.name.trim() && !categories.find(c => c.name.toLowerCase() === newCategory.name.trim().toLowerCase())) {
          const categoryToAdd: Category = {
              ...newCategory,
              id: crypto.randomUUID(),
              name: newCategory.name.trim(),
          };
          setCategories([...categories, categoryToAdd]);
          return true;
      }
      alert("Category name cannot be empty or already exists.");
      return false;
  };

  const handleDeleteCategory = (idToDelete: string) => {
      const categoryToDelete = categories.find(c => c.id === idToDelete);
      if (!categoryToDelete || categoryToDelete.name === 'Other') {
          alert("The 'Other' category cannot be deleted.");
          return;
      }
      if (window.confirm(`Are you sure you want to delete "${categoryToDelete.name}"? All associated expenses will be moved to 'Other'.`)) {
          setExpenses(prevExpenses => prevExpenses.map(exp => 
              exp.category === categoryToDelete.name ? { ...exp, category: 'Other' } : exp
          ));
          setCategories(prevCategories => prevCategories.filter(c => c.id !== idToDelete));
      }
  };

  const fetchInsights = async () => {
    setIsFetchingInsights(true);
    setInsights('');
    const result = await getSpendingInsights(expenses, goals);
    setInsights(result);
    setIsFetchingInsights(false);
  };

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter(exp => filterCategory === 'All' || exp.category === filterCategory)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, filterCategory]);

  const totalExpenses = useMemo(() => {
    return filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  }, [filteredExpenses]);

  const categoryData = useMemo(() => {
    const data = filteredExpenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [filteredExpenses]);

  const categoryColorMap = useMemo(() => {
    return categories.reduce((acc, cat) => {
      acc[cat.name] = cat.color;
      return acc;
    }, {} as Record<string, string>);
  }, [categories]);

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <header className="bg-surface shadow-md">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ChartPieIcon className="text-primary"/> AI Expense Tracker
          </h1>
          <Button onClick={() => setIsExpenseModalOpen(true)}>
            <PlusIcon className="w-5 h-5 mr-2" /> Add Expense
          </Button>
        </div>
      </header>

      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
                <h2 className="text-xl font-semibold text-white mb-4">Monthly Summary</h2>
                {filteredExpenses.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[300px]">
                        <div>
                             <h3 className="text-center text-lg font-medium mb-2 text-gray-300">By Category</h3>
                             <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>
                                    {categoryData.map((entry) => (
                                    <Cell key={`cell-${entry.name}`} fill={categoryColorMap[entry.name] || '#cccccc'} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} />
                                <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div>
                            <h3 className="text-center text-lg font-medium mb-2 text-gray-300">Total Spending</h3>
                             <p className="text-4xl font-bold text-center text-white mt-20">₹{totalExpenses.toFixed(2)}</p>
                        </div>
                    </div>
                ) : (
                    <p className="text-center text-gray-400 py-10">No expenses to display. Add one to get started!</p>
                )}
            </Card>

            <Card>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Expense History</h2>
                <Select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="w-40">
                  <option value="All">All Categories</option>
                  {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                </Select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-gray-700">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Notes</th>
                      <th className="p-3">Category</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map(exp => (
                      <tr key={exp.id} className="border-b border-gray-800 hover:bg-gray-800">
                        <td className="p-3">{new Date(exp.date).toLocaleDateString()}</td>
                        <td className="p-3 max-w-xs truncate">{exp.notes}</td>
                        <td className="p-3">{exp.category}</td>
                        <td className="p-3 text-right font-mono">₹{exp.amount.toFixed(2)}</td>
                        <td className="p-3">
                          <div className="flex justify-center items-center space-x-2">
                            <button onClick={() => openEditExpenseModal(exp)} className="text-blue-400 hover:text-blue-300"><PencilIcon /></button>
                            <button onClick={() => handleDeleteExpense(exp.id)} className="text-red-400 hover:text-red-300"><TrashIcon /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Savings Goals</h2>
                <Button variant="secondary" onClick={() => setIsGoalModalOpen(true)} size="sm"><PlusIcon /></Button>
              </div>
              <div className="space-y-4">
                {goals.length > 0 ? goals.map(goal => (
                  <div key={goal.id}>
                    <div className="flex justify-between items-center mb-1">
                        <span className="font-semibold">{goal.name}</span>
                        <div className="flex items-center space-x-2">
                            <button onClick={() => openAddMoneyModal(goal)} className="text-secondary hover:text-emerald-400" title="Add money"><PlusIcon className="w-5 h-5"/></button>
                            <button onClick={() => openEditGoalModal(goal)} className="text-blue-400 hover:text-blue-300" title="Edit goal"><PencilIcon className="w-4 h-4"/></button>
                            <button onClick={() => handleDeleteGoal(goal.id)} className="text-red-400 hover:text-red-300" title="Delete goal"><TrashIcon className="w-4 h-4" /></button>
                        </div>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2.5">
                      <div className="bg-secondary h-2.5 rounded-full" style={{ width: `${Math.min(100, (goal.savedAmount / goal.targetAmount) * 100)}%` }}></div>
                    </div>
                    <p className="text-sm text-right mt-1 text-gray-400">₹{goal.savedAmount.toFixed(2)} / ₹{goal.targetAmount.toFixed(2)}</p>
                  </div>
                )) : <p className="text-gray-400 text-center">No savings goals yet.</p>}
              </div>
            </Card>
            <Card>
                <h2 className="text-xl font-semibold text-white mb-4">AI Insights</h2>
                <Button onClick={fetchInsights} disabled={isFetchingInsights} className="w-full">
                    {isFetchingInsights ? 'Analyzing...' : 'Generate Smart Suggestions'}
                </Button>
                {isFetchingInsights && <div className="text-center mt-4">Getting insights from Gemini...</div>}
                {insights && (
                    <div className="prose prose-invert mt-4 max-w-none prose-p:text-gray-300 prose-headings:text-white prose-strong:text-white" dangerouslySetInnerHTML={{ __html: marked(insights) }}/>
                )}
            </Card>
             <Card>
                <h2 className="text-xl font-semibold text-white mb-4">Settings</h2>
                <Button onClick={() => setIsCategoryModalOpen(true)} className="w-full" variant="secondary">Manage Categories</Button>
            </Card>
          </div>
        </div>
      </main>

      <Modal isOpen={isExpenseModalOpen} onClose={() => { setIsExpenseModalOpen(false); setExpenseToEdit(null); }} title={expenseToEdit ? 'Edit Expense' : 'Add New Expense'}>
        <ExpenseForm 
            onSubmit={expenseToEdit ? handleEditExpense : handleAddExpense} 
            onClose={() => { setIsExpenseModalOpen(false); setExpenseToEdit(null); }}
            expenseToEdit={expenseToEdit}
            categories={categories}
        />
      </Modal>

      <Modal isOpen={isGoalModalOpen} onClose={() => { setIsGoalModalOpen(false); setGoalToEdit(null); }} title={goalToEdit ? 'Edit Goal' : 'Add New Goal'}>
        <GoalForm 
            onSubmit={goalToEdit ? handleEditGoal : handleAddGoal}
            onClose={() => { setIsGoalModalOpen(false); setGoalToEdit(null); }}
            goalToEdit={goalToEdit}
        />
      </Modal>

      <Modal isOpen={isAddMoneyModalOpen} onClose={() => setIsAddMoneyModalOpen(false)} title={`Add Money to ${goalToAddMoney?.name || 'Goal'}`}>
        {goalToAddMoney && <AddMoneyForm 
            onSubmit={handleAddMoneyToGoal} 
            onClose={() => setIsAddMoneyModalOpen(false)}
            goalName={goalToAddMoney.name}
        />}
      </Modal>

      <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title="Manage Categories">
        <CategoryManager
            categories={categories}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
        />
      </Modal>

      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={() => { setShowCelebration(false); setCelebrationGoalName(null); }}>
          <div className="bg-surface p-6 rounded-lg shadow-xl text-center max-w-sm mx-4">
            <SparklesIcon className="mx-auto w-12 h-12 text-amber-400 animate-pulse" />
            <h3 className="text-2xl font-bold text-white mt-2">Goal completed!</h3>
            <p className="text-gray-300 mt-1">You reached "{celebrationGoalName}"</p>
            <div className="mt-4 text-5xl animate-bounce">🎉 🎊 🥳</div>
            <div className="mt-4"><Button onClick={() => { setShowCelebration(false); setCelebrationGoalName(null); }}>Close</Button></div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;
