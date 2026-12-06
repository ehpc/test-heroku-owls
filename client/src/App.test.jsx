import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { act } from 'react-dom/test-utils';
import { vi } from 'vitest';
import App from './App';

test('navigates Home and Test and displays the API response', async () => {
  const originalFetch = global.fetch;
  const fetchFixture = vi.fn().mockResolvedValue({text: () => Promise.resolve('isolated API response')});
  const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
  global.fetch = fetchFixture;
  window.history.pushState({}, '', '/');
  let view;
  try {
    await act(async () => { view = render(<App />); });
    expect(view.getByText('HOME')).toBeInTheDocument();
    expect(fetchFixture).toHaveBeenCalledWith('/api/test');
    expect(alert).toHaveBeenCalledWith('isolated API response');

    fireEvent.click(view.getByText('Test'));
    expect(window.location.pathname).toBe('/test');
    expect(view.getByText('TEST')).toBeInTheDocument();

    fireEvent.click(view.getByText('Home'));
    expect(window.location.pathname).toBe('/');
    expect(view.getByText('HOME')).toBeInTheDocument();
  } finally {
    if (view) view.unmount();
    global.fetch = originalFetch;
    alert.mockRestore();
    window.history.pushState({}, '', '/');
  }
});
