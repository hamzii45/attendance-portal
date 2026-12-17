import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders attendance portal UI without crashing', () => {
  const { container } = render(<App />);
  expect(container.firstChild).not.toBeNull();
});
