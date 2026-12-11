import React, { useEffect, useRef, useState } from 'react';
import { fetchTasks, createTask, toggleTask, deleteTask } from './api';
import TaskForm from './components/TaskForm.jsx';
import TaskList from './components/TaskList.jsx';
import FilterBar from './components/FilterBar.jsx';
import SearchBox from './components/SearchBox.jsx';

function App() {
  const requestIdRef = useRef(0);
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState(() => {
    const value = new URLSearchParams(window.location.search).get('filter');

    return ['all', 'active', 'completed'].includes(value) ? value : 'all';
  });
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [toggleError, setToggleError] = useState('');
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError('');

    fetchTasks({ filter, query })
      .then((result) => {
        if (requestId !== requestIdRef.current) return;
        setTasks(result);
      })
      .catch((error) => {
        if (requestId !== requestIdRef.current) return;

        setError(error.message || 'Failed to load tasks.');
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return;

        setLoading(false);
      });
  }, [filter, query, retryCount]);

  async function handleAdd(title) {
    const task = await createTask(title);
    setTasks((prev) => [...prev, task]);
  }

  async function handleToggle(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    const previousCompleted = task.completed;
    setToggleError('');
    setTasks((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !previousCompleted } : item,
      ),
    );
    try {
      await toggleTask(id);
    } catch (error) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, completed: previousCompleted } : item,
        ),
      );
      setToggleError('Failed to update task.');
    }
  }

  async function handleDelete(id) {
    await deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  function handleFilterChange(newFilter) {
    setFilter(newFilter);

    const params = new URLSearchParams(window.location.search);

    if (newFilter === 'all') {
      params.delete('filter');
    } else {
      params.set('filter', newFilter);
    }

    const searchString = params.toString();
    const newUrl = `${window.location.pathname}${
      searchString ? `?${searchString}` : ''
    }${window.location.hash}`;

    window.history.pushState({}, '', newUrl);
  }

  /* useEffect helps to rerender the component when the URL changes */
  useEffect(() => {
    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      const value = params.get('filter');
      setFilter(['all', 'active', 'completed'].includes(value) ? value : 'all');
    }

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  return (
    <div className='app'>
      <h1>Task Manager</h1>

      <TaskForm onAdd={handleAdd} />
      <FilterBar
        filter={filter}
        onChange={handleFilterChange}
      />
      <SearchBox onSearch={setQuery} />

      {loading ? (
        <p>Loading…</p>
      ) : error ? (
        <div>
          <p role='alert'>{error}</p>
          <button
            name='retry'
            onClick={() => setRetryCount((prev) => prev + 1)}
          >
            Retry
          </button>
        </div>
      ) : (
        <TaskList
          tasks={tasks}
          onToggle={handleToggle}
          onDelete={handleDelete}
        />
      )}
      {toggleError && <p role='alert'>{toggleError}</p>}
    </div>
  );
}

export default App;
