import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SearchForm, pickSurprise } from './SearchForm';
import { useApp } from '@/store/app';
import { countryInfo } from '@/data/countries';

function setup() {
  useApp.setState({ locale: 'uk' });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <SearchForm />
    </QueryClientProvider>,
  );
}

describe('SearchForm', () => {
  it('asks to pick cities when submitted empty', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Спланувати поїздку/ }));
    expect(await screen.findAllByText('Обери місто зі списку')).toHaveLength(2);
  });

  it('people stepper stays within 1..20', async () => {
    setup();
    const minus = screen.getByRole('button', { name: '−1' });
    await userEvent.click(minus);
    await userEvent.click(minus);
    expect(screen.getByRole('status')).toHaveTextContent('1');
    expect(minus).toBeDisabled();
  });
});

describe('pickSurprise', () => {
  it('economy picks only cheap countries', () => {
    for (let i = 0; i < 20; i++) {
      const c = pickSurprise('economy', undefined, () => i / 20);
      expect(countryInfo(c.countryCode).priceLevel).toBeLessThanOrEqual(0.7);
    }
  });
});
