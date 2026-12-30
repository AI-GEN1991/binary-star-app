export const Face = ({ name, className = 'av' }: { name: string; className?: string }) => <span className={className + ' initial'} aria-hidden="true">{(name.trim()[0] || '?').toUpperCase()}</span>;
