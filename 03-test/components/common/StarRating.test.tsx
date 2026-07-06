import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StarRating } from '@/components/common/StarRating';

describe('StarRating', () => {
  it('рендерит правильное количество звёзд', () => {
    render(<StarRating value={0} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars).toHaveLength(5);
  });

  it('рендерит кастомное количество звёзд', () => {
    render(<StarRating value={0} onChange={() => {}} max={10} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars).toHaveLength(10);
  });

  it('отмечает активные звёзды', () => {
    render(<StarRating value={3} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars[0]).toHaveAttribute('aria-checked', 'true');
    expect(stars[1]).toHaveAttribute('aria-checked', 'true');
    expect(stars[2]).toHaveAttribute('aria-checked', 'true');
    expect(stars[3]).toHaveAttribute('aria-checked', 'false');
    expect(stars[4]).toHaveAttribute('aria-checked', 'false');
  });

  it('вызывает onChange при клике на звезду', () => {
    const handleChange = vi.fn();
    render(<StarRating value={0} onChange={handleChange} />);
    
    const stars = screen.getAllByRole('radio');
    fireEvent.click(stars[2]);
    
    expect(handleChange).toHaveBeenCalledWith(3);
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it('имеет правильный aria-label для 1 звезды', () => {
    render(<StarRating value={1} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars[0]).toHaveAccessibleName('1 звезда');
  });

  it('имеет правильный aria-label для 2-4 звёзд', () => {
    render(<StarRating value={3} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars[0]).toHaveAccessibleName('1 звезда');
    expect(stars[1]).toHaveAccessibleName('2 звезды');
    expect(stars[2]).toHaveAccessibleName('3 звезды');
    expect(stars[3]).toHaveAccessibleName('4 звезды');
  });

  it('имеет правильный aria-label для 5 звёзд', () => {
    render(<StarRating value={5} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars[4]).toHaveAccessibleName('5 звёзд');
  });

  it('имеет role="radiogroup" у контейнера', () => {
    render(<StarRating value={0} onChange={() => {}} />);
    
    const container = screen.getByRole('radiogroup');
    expect(container).toBeInTheDocument();
    expect(container).toHaveAttribute('aria-label', 'Оценка');
  });

  it('каждая звезда имеет role="radio"', () => {
    render(<StarRating value={0} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    expect(stars).toHaveLength(5);
  });

  it('обрабатывает множественные клики', () => {
    const handleChange = vi.fn();
    render(<StarRating value={0} onChange={handleChange} />);
    
    const stars = screen.getAllByRole('radio');
    
    fireEvent.click(stars[1]);
    expect(handleChange).toHaveBeenCalledWith(2);
    
    fireEvent.click(stars[4]);
    expect(handleChange).toHaveBeenCalledWith(5);
    
    expect(handleChange).toHaveBeenCalledTimes(2);
  });

  it('отображает символ звезды', () => {
    render(<StarRating value={3} onChange={() => {}} />);
    
    const stars = screen.getAllByRole('radio');
    stars.forEach(star => {
      expect(star).toHaveTextContent('★');
    });
  });
});