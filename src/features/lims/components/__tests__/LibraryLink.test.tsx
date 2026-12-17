// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { LibraryLink } from '../LibraryLink';

afterEach(cleanup);

describe('LibraryLink', () => {
  it('links to the library, so the keyboard can open it', () => {
    render(
      <MemoryRouter>
        <LibraryLink libraryId='L9900001' />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'L9900001' }).getAttribute('href')).toBe(
      '/libraries/L9900001'
    );
  });

  it('keeps the click from reaching the row, which would navigate again', async () => {
    const onRowClick = vi.fn();
    render(
      <MemoryRouter>
        <div onClick={onRowClick}>
          <LibraryLink libraryId='L9900001' />
        </div>
      </MemoryRouter>
    );

    await userEvent.click(screen.getByRole('link', { name: 'L9900001' }));

    expect(onRowClick).not.toHaveBeenCalled();
  });
});
