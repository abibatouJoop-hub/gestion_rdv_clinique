import { construireParams } from './http-params';

describe('construireParams', () => {
  it('ignore les critères vides et répète les tris', () => {
    const params = construireParams(
      { recherche: '  Diallo ', vide: '  ', absent: null, rien: undefined, libre: false, id: 3 },
      { page: 0, size: 20, sort: ['nom,asc', 'prenom,asc'] },
    );
    expect(params.get('recherche')).toBe('Diallo');
    expect(params.has('vide')).toBe(false);
    expect(params.has('absent')).toBe(false);
    expect(params.has('rien')).toBe(false);
    expect(params.get('libre')).toBe('false');
    expect(params.get('id')).toBe('3');
    expect(params.get('page')).toBe('0');
    expect(params.getAll('sort')).toEqual(['nom,asc', 'prenom,asc']);
  });
});
