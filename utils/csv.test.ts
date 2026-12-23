import { describe, expect, it } from 'vitest';
import { parseCsvText } from './csv';

describe('parseCsvText', () => {
  it('parses rows and normalizes headers to lower_snake_case', () => {
    const csv = [
      'First Name,Last Name,Email,Cohort',
      'Thabo,Molefe,thabo@example.com,2026 Intake',
      'Naledi,Khumalo,naledi@example.com,2025 Intake',
    ].join('\n');

    const rows = parseCsvText(csv);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      first_name: 'Thabo',
      last_name: 'Molefe',
      email: 'thabo@example.com',
      cohort: '2026 Intake',
    });
  });

  it('strips a UTF-8 BOM and trims values', () => {
    const csv = '﻿org_name, admin_email \nAllen Grey, admin@x.com ';
    const rows = parseCsvText(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].org_name).toBe('Allen Grey');
    expect(rows[0].admin_email).toBe('admin@x.com');
  });

  it('returns an empty array for empty input', () => {
    expect(parseCsvText('')).toEqual([]);
    expect(parseCsvText('   \n  ')).toEqual([]);
  });

  it('drops fully empty rows', () => {
    const csv = 'a,b\n1,2\n,\n3,4';
    const rows = parseCsvText(csv);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.a)).toEqual(['1', '3']);
  });

  it('handles quoted fields containing commas', () => {
    const csv = 'name,note\n"Molefe, Thabo","said ""hi"""';
    const rows = parseCsvText(csv);
    expect(rows[0].name).toBe('Molefe, Thabo');
    expect(rows[0].note).toBe('said "hi"');
  });
});
