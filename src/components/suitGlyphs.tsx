export const SPADE_PATH =
  'M50 7C40 21 22 33 22 47c0 10 8 17 17 17 6 0 10-3 12-7-1 10-5 18-11 24h20c-6-6-10-14-11-24 2 4 6 7 12 7 9 0 17-7 17-17C78 33 60 21 50 7z';

export const HEART_PATH =
  'M50 90C22 68 8 51 8 35 8 21 18 10 31 10c8 0 15 4 19 11 4-7 11-11 19-11 13 0 23 11 23 25 0 16-14 33-42 55z';

export const DIAMOND_PATH = 'M50 6l38 44-38 44L12 50z';

export function ClubShapes(): JSX.Element {
  return (
    <g>
      <circle cx="50" cy="30" r="14" />
      <circle cx="29" cy="57" r="14" />
      <circle cx="71" cy="57" r="14" />
      <path d="M46 61c2 12 2 21 0 29h8c-2-8-2-17 0-29z" />
    </g>
  );
}
