### Part 1 — Find and Fix the Bugs

# 1. Toggling a task's checkbox should reliably update the UI every time — not just "usually."

    1. The `handleToggle()` directly mutated the existing task object and passed the same tasks array reference back to React using setTasks() state every time.
    2. React uses state to determine whether an update requires a re-render. Since the original array reference was reused, React skip rendering, causing the checkbox unchanged.
    3. Replaced direct state mutation with an immutable update using map(), Used functional state updater to get latest state. Created new object for the task being updated while preserving the other tasks.

# 2. Deleting or reordering tasks shouldn't cause other tasks' checkboxes, input focus, or state to jump to the wrong row.

    1. Task list used array indexes as React keys.
    2. Array indexes not stable identifiers. When tasks are deleted, React may reuse component instances for different tasks causing checkbox state, input values or focus to appear on wrong row.
    3. Replaced the array index with task's unique ID, allowing React to correctly identify and preserve individual task components.

# 3. Typing quickly in the search box should eventually settle on searching for what you actually typed — not fire a burst of stale, overlapping searches.

    1. Search effect scheduled a new timeout whenever the input changed but did not clear the previously scheduled timeout.
    2. Multiple scheduled callbacks execute, triggering unnecessary search requests while user still typing.
    Added clearTimeout() in the effect cleanup function.
    3. Added clearTimeout() in the effect cleanup function, search callback now executes after the pause from user typing, rather than for every keystroke.
