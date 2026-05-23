import { useState } from 'react';

interface Props {
  onClose: () => void;
  onProtect: (password: string) => void;
}

export function PasswordModal({ onClose, onProtect }: Props) {
  const [password, setPassword] = useState('');

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-label="Protéger par mot de passe">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Protéger par mot de passe</h2>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <div className="modal-body">
          <label>
            Mot de passe:
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="Entrez le mot de passe"
              autoFocus
            />
          </label>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button
            className="btn-primary"
            onClick={() => onProtect(password)}
            disabled={!password}
          >
            Protéger
          </button>
        </div>
      </div>
    </div>
  );
}
