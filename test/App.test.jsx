import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import App from '../src/App.jsx';
import { fetchTasks, toggleTask, deleteTask } from '../src/api';

vi.mock('../src/api', () => ({
  fetchTasks: vi.fn(),
  createTask: vi.fn(),
  toggleTask: vi.fn(),
  deleteTask: vi.fn(),
}));

const mockTasks = [
  { id: 1, title: 'Fixing Bug', completed: false },
  { id: 2, title: 'Build a new Feature', completed: true },
  { id: 3, title: 'Writing test cases', completed: false },
];

describe('Task Manager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/');
    fetchTasks.mockResolvedValue(mockTasks);
    toggleTask.mockResolvedValue({ completed: true });
    deleteTask.mockResolvedValue({ success: true });
  });

  it('renders the heading', async () => {
    render(<App />);

    expect(screen.getByText('Task Manager')).toBeInTheDocument();
  });

  it('shows seeded tasks after loading', async () => {
    render(<App />);

    expect(await screen.findByText('Fixing Bug')).toBeInTheDocument();
    expect(screen.getByText('Build a new Feature')).toBeInTheDocument();
    expect(screen.getByText('Writing test cases')).toBeInTheDocument();
  });

  it('updates a task checkbox when toggled', async () => {
    render(<App />);

    await screen.findByText('Fixing Bug');

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);

    await waitFor(() => {
      expect(toggleTask).toHaveBeenCalledWith(1);
    });

    await waitFor(() => {
      expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
    });
  });

  it('removes a task after deletion', async () => {
    render(<App />);

    await screen.findByText('Fixing Bug');

    const deleteButtons = screen.getAllByRole('button', {
      name: /delete/i,
    });

    fireEvent.click(deleteButtons[0]);

    await waitFor(() => {
      expect(deleteTask).toHaveBeenCalledWith(1);
    });

    await waitFor(() => {
      expect(screen.queryByText('Fixing Bug')).not.toBeInTheDocument();
    });
  });

  it('ignores an older fetch response when a newer filter request finishes first', async () => {
    let resolveFirstRequest;

    fetchTasks
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstRequest = resolve;
          }),
      )
      .mockResolvedValueOnce([
        { id: 2, title: 'Completed result', completed: true },
      ]);

    render(<App />);

    // Change the filter while the request is still pending.
    fireEvent.click(screen.getByRole('button', { name: /completed/i }));

    expect(await screen.findByText('Completed result')).toBeInTheDocument();

    // Resolve the older request after the newer one.
    resolveFirstRequest(mockTasks);

    await waitFor(() => {
      expect(screen.getByText('Completed result')).toBeInTheDocument();
      expect(screen.queryByText('Fixing Bug')).not.toBeInTheDocument();
    });
  });

  it('rolls back the checkbox when the toggle API fails', async () => {
    toggleTask.mockRejectedValueOnce(new Error('Request failed'));

    render(<App />);

    await screen.findByText('Fixing Bug');

    const checkbox = screen.getAllByRole('checkbox')[0];

    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);

    // Optimistic update: UI changes immediately.
    expect(checkbox).toBeChecked();

    // Failed request: UI rolls back.
    await waitFor(() => {
      expect(checkbox).not.toBeChecked();
    });
  });

  it('updates the URL when the filter changes', async () => {
    render(<App />);

    await screen.findByText('Fixing Bug');

    fireEvent.click(screen.getByRole('button', { name: /completed/i }));

    await waitFor(() => {
      expect(window.location.search).toContain('filter=completed');
    });
  });

  it('shows an error and allows retry when fetching tasks fails', async () => {
    fetchTasks
      .mockRejectedValueOnce(new Error('Unable to load tasks'))
      .mockResolvedValueOnce(mockTasks);

    render(<App />);

    expect(
      await screen.findByText(/unable to load tasks/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Fixing Bug')).toBeInTheDocument();

    expect(fetchTasks).toHaveBeenCalledTimes(2);
  });
});
