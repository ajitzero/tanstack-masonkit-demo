import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { newToolId, saveTool, trashTools, type Tool } from '../data/tools';
import { inputValue } from '../input';
import { setSaveAction } from '../saveAction';
import { useConfirm } from './Confirm';
import { Screen } from './Screen';

/**
 * The tool form, for a new tool or for editing one. Delete asks first and then moves the tool to the trash
 * rather than destroying it, so it can be restored; the trash page is where it goes for good.
 */
export function ToolForm({ tool }: { tool?: Tool }) {
  const navigate = useNavigate();
  const { confirm, overlay } = useConfirm();
  const [name, setName] = useState(tool?.name ?? '');
  const [description, setDescription] = useState(tool?.description ?? '');
  const [error, setError] = useState('');

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('A tool needs a name.');
      return;
    }
    const saved: Tool = {
      id: tool?.id ?? newToolId(),
      name: trimmed,
      description: description.trim(),
      createdAt: tool?.createdAt ?? Date.now(),
      deletedOn: tool?.deletedOn ?? null,
    };
    void saveTool(saved).then(() => navigate({ to: '/tools' }));
  };

  const trash = () => {
    if (!tool) return;
    confirm({
      title: 'Delete tool?',
      message: `“${tool.name}” moves to the trash, where you can restore it.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        void trashTools([tool.id]).then(() => navigate({ to: '/tools' }));
      },
    });
  };

  // On a phone Save also sits in the native header, outside this page's React tree, so the header calls the
  // latest save through app/saveAction.ts.
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => setSaveAction(() => latest.current()), []);

  return (
    <>
      {overlay}
      <Screen>
        <div className="form">
          <div className="form-field">
            <span className="form-label">Name</span>
            <input
              className="form-input"
              placeholder="What is this tool called?"
              value={name}
              onInput={(event) => {
                setName(inputValue(event));
                setError('');
              }}
            />
          </div>
          <div className="form-field">
            <span className="form-label">Description</span>
            <textarea
              className="form-input form-input-multiline"
              placeholder="What does it do? Optional."
              value={description}
              onInput={(event) => setDescription(inputValue(event))}
            />
          </div>
          {!!error && <span className="form-error">{error}</span>}
          <div className="form-actions">
            {!!tool && (
              <div className="button button-danger" onClick={trash}>
                <span className="button-text">Delete</span>
              </div>
            )}
            <div className="button" onClick={save}>
              <span className="button-text">Save</span>
            </div>
          </div>
        </div>
      </Screen>
    </>
  );
}
