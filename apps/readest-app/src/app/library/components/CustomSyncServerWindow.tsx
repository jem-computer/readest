import React, { useEffect, useState } from 'react';
import { MdSync, MdCheck, MdClose } from 'react-icons/md';
import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import { useSettingsStore } from '@/store/settingsStore';
import { saveSysSettings } from '@/helpers/settings';
import Dialog from '@/components/Dialog';

export const setCustomSyncServerDialogVisible = (visible: boolean) => {
  const dialog = document.getElementById('custom_sync_server_window');
  if (dialog) {
    const event = new CustomEvent('setDialogVisibility', {
      detail: { visible },
    });
    dialog.dispatchEvent(event);
  }
};

type ConnectionStatus = 'idle' | 'testing' | 'connected' | 'error';

export const CustomSyncServerWindow: React.FC = () => {
  const _ = useTranslation();
  const { envConfig } = useEnv();
  const { settings } = useSettingsStore();
  const [isOpen, setIsOpen] = useState(false);
  const [serverUrl, setServerUrl] = useState(settings.customSyncServerUrl || '');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const dialog = document.getElementById('custom_sync_server_window');
    if (!dialog) return;
    const handler = (e: Event) => {
      const { visible } = (e as CustomEvent).detail;
      setIsOpen(visible);
      if (visible) {
        setServerUrl(settings.customSyncServerUrl || '');
        setConnectionStatus(settings.customSyncServerUrl ? 'connected' : 'idle');
        setErrorMessage('');
      }
    };
    dialog.addEventListener('setDialogVisibility', handler);
    return () => dialog.removeEventListener('setDialogVisibility', handler);
  }, [settings.customSyncServerUrl]);

  const testConnection = async () => {
    if (!serverUrl.trim()) return;
    setConnectionStatus('testing');
    setErrorMessage('');

    try {
      const url = serverUrl.replace(/\/+$/, '');
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.server === 'readest-sync') {
        setConnectionStatus('connected');
      } else {
        setConnectionStatus('error');
        setErrorMessage(_('Server responded but does not appear to be a readest-sync server'));
      }
    } catch (err) {
      setConnectionStatus('error');
      setErrorMessage(err instanceof Error ? err.message : _('Failed to connect'));
    }
  };

  const handleSave = async () => {
    const url = serverUrl.trim() || undefined;
    await saveSysSettings(envConfig, 'customSyncServerUrl', url);
    setIsOpen(false);
    // Reload to re-initialize SyncClient with new URL
    window.location.reload();
  };

  const handleClear = async () => {
    setServerUrl('');
    setConnectionStatus('idle');
    setErrorMessage('');
    await saveSysSettings(envConfig, 'customSyncServerUrl', undefined);
    setIsOpen(false);
    window.location.reload();
  };

  const StatusIcon = () => {
    switch (connectionStatus) {
      case 'testing':
        return <MdSync className='animate-reverse-spin text-info' size={20} />;
      case 'connected':
        return <MdCheck className='text-success' size={20} />;
      case 'error':
        return <MdClose className='text-error' size={20} />;
      default:
        return null;
    }
  };

  return (
    <div id='custom_sync_server_window'>
      <Dialog
        isOpen={isOpen}
        title={_('Custom Sync Server')}
        onClose={() => setIsOpen(false)}
        boxClassName='sm:!h-auto sm:!max-h-[400px]'
      >
        <div className='flex flex-col gap-4 pb-4'>
          <p className='text-base-content/70 text-sm'>
            {_(
              'Connect to a self-hosted readest-sync server. When configured, sync bypasses Readest cloud and uses your server instead.',
            )}
          </p>

          <div className='form-control w-full'>
            <label className='label py-1'>
              <span className='label-text font-medium'>{_('Server URL')}</span>
              <StatusIcon />
            </label>
            <input
              type='url'
              placeholder='http://100.x.x.x:8787'
              className='input input-bordered h-12 w-full focus:outline-none focus:ring-0'
              spellCheck='false'
              value={serverUrl}
              onChange={(e) => {
                setServerUrl(e.target.value);
                setConnectionStatus('idle');
                setErrorMessage('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') testConnection();
              }}
            />
            {errorMessage && (
              <label className='label py-1'>
                <span className='label-text-alt text-error'>{errorMessage}</span>
              </label>
            )}
          </div>

          <div className='flex gap-2'>
            <button
              className='btn btn-outline btn-sm flex-1'
              onClick={testConnection}
              disabled={!serverUrl.trim() || connectionStatus === 'testing'}
            >
              {connectionStatus === 'testing' ? _('Testing...') : _('Test Connection')}
            </button>
            <button
              className='btn btn-primary btn-sm flex-1'
              onClick={handleSave}
              disabled={connectionStatus === 'testing'}
            >
              {_('Save')}
            </button>
          </div>

          {settings.customSyncServerUrl && (
            <button className='btn btn-ghost btn-sm text-error' onClick={handleClear}>
              {_('Disconnect & Use Readest Cloud')}
            </button>
          )}
        </div>
      </Dialog>
    </div>
  );
};
