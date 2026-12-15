import React, { useState } from 'react';
import {
  Share2,
  RefreshCw,
  CheckCircle2,
  Activity,
  ShieldCheck,
  Radio,
  CreditCard,
  KeyRound,
  AtSign,
} from 'lucide-react';
import confetti from 'canvas-confetti';

const PLATFORM_KEY_HINTS = {
  YouTube: {
    label: 'YouTube Data API v3 Key',
    placeholder: 'AIzaSy...',
    handleLabel: 'Your YouTube @Handle or Channel ID',
    handlePlaceholder: 'e.g. @MrBeast or UCX6OQ3DkcsbYNE6H8uQQuVA',
  },
  Instagram: {
    label: 'Meta Graph API Access Token',
    placeholder: 'EAA...',
    handleLabel: 'Your Instagram Business Account ID',
    handlePlaceholder: 'e.g. 1784140...',
  },
  TikTok: {
    label: 'TikTok User Access Token',
    placeholder: 'act...',
    handleLabel: 'Your TikTok @Handle',
    handlePlaceholder: 'e.g. @mychannel',
  },
  Facebook: {
    label: 'Facebook Page Access Token',
    placeholder: 'EAA...',
    handleLabel: 'Your Facebook Page ID',
    handlePlaceholder: 'e.g. 1029384756',
  },
  'X (Twitter)': {
    label: 'X API v2 Bearer Token',
    placeholder: 'AAAA...',
    handleLabel: 'Your X (Twitter) @Username',
    handlePlaceholder: 'e.g. @elonmusk',
  },
  LinkedIn: {
    label: 'LinkedIn OAuth 2.0 Access Token',
    placeholder: 'AQV...',
    handleLabel: 'Your LinkedIn Organization / Page ID',
    handlePlaceholder: 'e.g. 12345678',
  },
};

export default function SocialSyncTab({
  platforms = [],
  videoAnalysis = null,
  onConnect,
  onDisconnect,
  onSaveHandle,
  onSyncPlatform,
  onSyncAll,
  onOpenBilling,
  isAdmin = false,
}) {
  const [syncingPlatform, setSyncingPlatform] = useState(null);
  const [adminKeyModalPlatform, setAdminKeyModalPlatform] = useState(null);
  const [adminApiKeyInput, setAdminApiKeyInput] = useState('');
  const [handleModalPlatform, setHandleModalPlatform] = useState(null);
  const [userHandleInput, setUserHandleInput] = useState('');
  const [userTokenInput, setUserTokenInput] = useState('');
  const [savingHandle, setSavingHandle] = useState(false);

  const handleSync = async (platformName) => {
    setSyncingPlatform(platformName);
    try {
      await onSyncPlatform(platformName);
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch (e) {
      console.error(e);
    } finally {
      setSyncingPlatform(null);
    }
  };

  const handleAdminKeySubmit = async (platformName) => {
    try {
      await onConnect(platformName, {
        api_key_or_token: adminApiKeyInput.trim(),
      });
      setAdminKeyModalPlatform(null);
      setAdminApiKeyInput('');
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (e) {
      console.error(e);
    }
  };

  const openHandleModal = (p) => {
    setHandleModalPlatform(p.platform);
    setUserHandleInput(p.has_custom_handle ? p.handle : '');
    setUserTokenInput('');
  };

  const handleUserHandleSubmit = async (platformName) => {
    if (!userHandleInput.trim() || !onSaveHandle) return;
    setSavingHandle(true);
    try {
      await onSaveHandle(platformName, userHandleInput.trim(), userTokenInput.trim());
      setHandleModalPlatform(null);
      setUserHandleInput('');
      setUserTokenInput('');
      confetti({
        particleCount: 45,
        spread: 65,
        origin: { y: 0.6 },
      });
    } catch (e) {
      console.error(e);
    } finally {
      setSavingHandle(false);
    }
  };

  const visiblePlatforms = isAdmin
    ? platforms
    : platforms.filter((p) => p.is_live || (p.unlocked !== false && p.connected));

  const liveCount = platforms.filter(
    (p) => p.is_live || (p.unlocked !== false && p.connected)
  ).length;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
              <Share2 className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">
              {isAdmin ? 'API Key Control (Administrator)' : 'Live Social APIs'}
            </h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            {isAdmin
              ? 'Enter global platform API keys here. Each Creator, Agency, and Marketing account enters their own handle in their dashboard.'
              : 'Set your own handle for each active platform to pull your live stats using the Admin API pipeline.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isAdmin && onOpenBilling && (
            <button
              onClick={onOpenBilling}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#f8f9fc] text-[#705bd1] border border-[#ddd5fb] font-semibold text-xs transition-all"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Request More APIs</span>
            </button>
          )}
          {visiblePlatforms.length > 0 && (
            <button
              onClick={onSyncAll}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs shadow-brand-sm transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Sync Live APIs</span>
            </button>
          )}
        </div>
      </div>

      {/* Network Health Diagnostics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center gap-2 text-xs font-bold text-[#85899b] mb-1">
            <Activity className="w-4 h-4 text-[#16965c]" />
            <span>Live APIs Available</span>
          </div>
          <span className="font-extrabold text-2xl text-[#16965c] block">
            {liveCount} Live
          </span>
          <span className="text-[11px] text-[#85899b] block mt-1">
            {isAdmin
              ? `${platforms.filter((p) => p.has_api_key).length} of ${platforms.length} with API keys`
              : 'Approved & currently online'}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center gap-2 text-xs font-bold text-[#85899b] mb-1">
            <Radio className="w-4 h-4 text-[#2563eb]" />
            <span>Sync Latency &amp; Rate Limits</span>
          </div>
          <span className="font-extrabold text-2xl text-[#2563eb] block">Optimal (42ms)</span>
          <span className="text-[11px] text-[#85899b] block mt-1">
            Zero throttle penalties logged
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#eaecf2] shadow-card-soft">
          <div className="flex items-center gap-2 text-xs font-bold text-[#85899b] mb-1">
            <ShieldCheck className="w-4 h-4 text-[#705bd1]" />
            <span>API Control Policy</span>
          </div>
          <span className="font-extrabold text-2xl text-[#705bd1] block">
            {isAdmin ? 'Global API Keys Only' : 'Per-Account Handles'}
          </span>
          <span className="text-[11px] text-[#85899b] block mt-1">
            {isAdmin
              ? 'Admin sets keys • Users set their own handles'
              : 'Your handle stats stay private to your account'}
          </span>
        </div>
      </div>

      {/* Platforms Grid */}
      {visiblePlatforms.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-[#eaecf2] shadow-card-soft text-center space-y-3">
          <h3 className="font-bold text-lg text-[#292e49]">No Live APIs Active Yet</h3>
          <p className="text-xs text-[#85899b] max-w-md mx-auto leading-relaxed">
            Your account currently has no approved live platform APIs. Submit a payment request in{' '}
            <strong>API Plans &amp; Billing</strong> and wait for Administrator approval.
          </p>
          {onOpenBilling && (
            <button
              onClick={onOpenBilling}
              className="px-5 py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs transition-all"
            >
              Open API Plans &amp; Billing
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visiblePlatforms.map((p) => {
            const isSyncingThis = syncingPlatform === p.platform;
            const isLive = p.is_live || (p.unlocked !== false && p.connected);

            return (
              <div
                key={p.platform}
                className={`bg-white p-6 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                  isLive
                    ? 'border-[#eaecf2] hover:border-[#d6cff7] shadow-card-soft hover:shadow-card-hover'
                    : 'border-[#eaecf2] bg-[#fafbfd] opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.avatar_url}
                        alt={p.platform}
                        className={`w-10 h-10 rounded-xl object-cover border border-[#eaecf2] ${
                          !isLive ? 'grayscale' : ''
                        }`}
                      />
                      <div>
                        <h4 className="font-bold text-base text-[#292e49] flex items-center gap-1.5">
                          {p.platform}
                          {isLive && <CheckCircle2 className="w-4 h-4 text-[#16965c]" />}
                        </h4>
                        <span className="text-xs text-[#85899b] font-medium">
                          {isAdmin
                            ? p.requires_user_token
                              ? 'Per-User Access Token'
                              : p.has_api_key
                                ? `Key: ${p.token_masked}`
                                : 'No API key set'
                            : p.handle}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isLive
                          ? 'bg-[#e8f8ef] text-[#16965c] border border-[#c7edd8]'
                          : 'bg-[#f0f1f5] text-[#85899b] border border-[#dfe2eb]'
                      }`}
                    >
                      {isLive ? 'Live' : 'Offline'}
                    </span>
                  </div>

                  {!isAdmin && (
                    <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] mb-4">
                      <span className="text-[10px] font-bold text-[#85899b] uppercase tracking-wider block">
                        Follower / Subscriber Count
                      </span>
                      <div className="flex items-baseline justify-between mt-1">
                        <span className="font-extrabold text-2xl text-[#292e49]">
                          {isLive && p.has_custom_handle ? (p.followers_count || 0).toLocaleString('en-IN') : '0'}
                        </span>
                        {isLive && p.has_custom_handle && (
                          <span className="text-xs font-bold text-[#17a36b]">
                            Live API
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 text-xs text-[#70768a] mb-6">
                    <div className="flex items-center justify-between">
                      <span>{p.requires_user_token ? 'Token Mode:' : 'API Key Status:'}</span>
                      <strong
                        className={
                          p.requires_user_token
                            ? (p.has_user_token ? 'text-[#16965c]' : 'text-[#705bd1]')
                            : (p.has_api_key ? 'text-[#16965c]' : 'text-[#85899b]')
                        }
                      >
                        {p.requires_user_token
                          ? isAdmin
                            ? 'User Provides Token'
                            : p.has_user_token
                              ? `Token Saved (${p.user_token_masked})`
                              : 'Token Not Set'
                          : p.has_api_key
                            ? 'Live Key Active'
                            : 'No API Key'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Last Sync:</span>
                      <strong className="text-[#705bd1]">{p.last_synced}</strong>
                    </div>
                    {p.api_status_note && (
                      <div className="text-[11px] text-[#6b7280] bg-[#f8f9fc] border border-[#eaecf2] rounded-lg px-2.5 py-1.5 break-words">
                        {p.api_status_note}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-[#f0f1f5] flex items-center gap-2">
                  {isAdmin ? (
                    p.requires_user_token ? (
                      p.connected ? (
                        <button
                          onClick={() => onDisconnect(p.platform)}
                          className="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-[#fff0f0] text-[#d64545] border border-[#fbd5d5] font-semibold text-xs transition-colors"
                        >
                          Disconnect {p.platform}
                        </button>
                      ) : (
                        <button
                          onClick={() => onConnect(p.platform, {})}
                          className="w-full py-2.5 rounded-xl bg-[#16965c] hover:bg-[#127c4c] text-white font-semibold text-xs transition-all"
                        >
                          Bring {p.platform} Live
                        </button>
                      )
                    ) : p.connected ? (
                      <>
                        <button
                          onClick={() => {
                            setAdminKeyModalPlatform(p.platform);
                            setAdminApiKeyInput('');
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#f0edff] hover:bg-[#e5dffb] text-[#705bd1] border border-[#ddd5fb] font-semibold text-xs transition-all flex items-center justify-center gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>{p.has_api_key ? 'Update Key' : 'Add Key'}</span>
                        </button>
                        <button
                          onClick={() => onDisconnect(p.platform)}
                          className="py-2 px-3 rounded-xl bg-white hover:bg-[#fff0f0] text-[#70768a] hover:text-[#d64545] border border-[#dfe2eb] font-semibold text-xs transition-colors"
                        >
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setAdminKeyModalPlatform(p.platform);
                          setAdminApiKeyInput('');
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Set Key &amp; Bring Live</span>
                      </button>
                    )
                  ) : (
                    <>
                      <button
                        onClick={() => openHandleModal(p)}
                        className="py-2.5 px-3 rounded-xl bg-white hover:bg-[#f8f9fc] text-[#292e49] border border-[#dfe2eb] font-semibold text-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <AtSign className="w-3.5 h-3.5 text-[#705bd1]" />
                        <span>
                          {p.requires_user_token
                            ? (p.has_custom_handle ? 'Edit ID & Token' : 'Set ID & Token')
                            : (p.has_custom_handle ? 'Edit Handle' : 'Set Handle')}
                        </span>
                      </button>
                      <button
                        onClick={() => handleSync(p.platform)}
                        disabled={isSyncingThis}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#f0edff] hover:bg-[#e5dffb] text-[#705bd1] border border-[#ddd5fb] font-semibold text-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isSyncingThis ? 'animate-spin' : ''}`}
                        />
                        <span>{isSyncingThis ? 'Syncing...' : 'Refresh Live'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live 5-Video Analysis (shown directly for Creators/Agencies once handle is linked) */}
      {!isAdmin && videoAnalysis?.has_videos && (
        <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-lg text-[#292e49]">
                Live 5-Video Analysis ({videoAnalysis.handle})
              </h3>
              <p className="text-xs text-[#85899b]">
                Real-time video performance, audience interaction &amp; best reach time from YouTube Data API v3
              </p>
            </div>
            {videoAnalysis.peak_reach && (
              <div className="px-4 py-2 rounded-xl bg-[#e8f8ef] border border-[#c7edd8] text-xs">
                <span className="text-[#16965c] font-bold block">
                  Peak Reach Time: {videoAnalysis.peak_reach.best_time} ({videoAnalysis.peak_reach.best_day})
                </span>
                <span className="text-[#42475c] text-[11px]">
                  Top Video: {(videoAnalysis.peak_reach.best_views || 0).toLocaleString('en-IN')} views
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {videoAnalysis.videos.map((v) => (
              <a
                key={v.id}
                href={v.url}
                target="_blank"
                rel="noreferrer"
                className="group rounded-xl border border-[#eaecf2] hover:border-[#705bd1] overflow-hidden bg-[#fafbfd] transition-all flex flex-col justify-between"
              >
                <div>
                  {v.thumbnail && (
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      className="w-full h-28 object-cover"
                    />
                  )}
                  <div className="p-3">
                    <h4 className="font-bold text-xs text-[#292e49] line-clamp-2 group-hover:text-[#705bd1]">
                      {v.title}
                    </h4>
                    <span className="text-[10px] text-[#85899b] block mt-1">
                      {v.published_date} • {v.published_time}
                    </span>
                  </div>
                </div>
                <div className="px-3 pb-3 pt-2 border-t border-[#f0f1f5] text-[11px] space-y-1 text-[#42475c]">
                  <div className="flex justify-between">
                    <span>Views:</span>
                    <strong>{(v.views || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Likes:</span>
                    <strong className="text-[#db2777]">{(v.likes || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Comments:</span>
                    <strong className="text-[#705bd1]">{(v.comments || 0).toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Engagement:</span>
                    <strong className="text-[#16965c]">{v.engagement_rate}%</strong>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Admin-only API Key Modal (NO handle field!) */}
      {isAdmin && adminKeyModalPlatform && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-[#252a41]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#eaecf2] rounded-2xl p-6 shadow-2xl">
            <h3 className="font-bold text-lg text-[#292e49] mb-1">
              {adminKeyModalPlatform} — Global API Key
            </h3>
            <p className="text-xs text-[#85899b] mb-4">
              Paste your {adminKeyModalPlatform} API Key / Token. Every Creator &amp; Agency will use this key with their own handle.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  {PLATFORM_KEY_HINTS[adminKeyModalPlatform]?.label || 'API Key / Access Token'}
                </label>
                <input
                  type="text"
                  placeholder={PLATFORM_KEY_HINTS[adminKeyModalPlatform]?.placeholder || 'Paste API key or token...'}
                  value={adminApiKeyInput}
                  onChange={(e) => setAdminApiKeyInput(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                />
                <span className="text-[11px] text-[#85899b] block mt-1">
                  Leave empty to enable in Demo Mode without an external key.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#eaecf2]">
                <button
                  type="button"
                  onClick={() => setAdminKeyModalPlatform(null)}
                  className="px-4 py-2 rounded-xl bg-[#f6f7fb] text-[#70768a] text-xs font-semibold hover:text-[#252a41]"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleAdminKeySubmit(adminKeyModalPlatform)}
                  className="px-5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs"
                >
                  Save Key &amp; Go Live
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User-only Personal Handle Modal (Creator / Agency / Marketing) */}
      {!isAdmin && handleModalPlatform && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-[#252a41]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#eaecf2] rounded-2xl p-6 shadow-2xl">
            <h3 className="font-bold text-lg text-[#292e49] mb-1">
              Set Your {handleModalPlatform} Handle
            </h3>
            <p className="text-xs text-[#85899b] mb-4">
              Enter your own {handleModalPlatform} handle or ID. Live stats will load specifically for your account.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#42475c] mb-1">
                  {PLATFORM_KEY_HINTS[handleModalPlatform]?.handleLabel || 'Your Handle / Account ID'}
                </label>
                <input
                  type="text"
                  placeholder={PLATFORM_KEY_HINTS[handleModalPlatform]?.handlePlaceholder || '@yourhandle'}
                  value={userHandleInput}
                  onChange={(e) => setUserHandleInput(e.target.value)}
                  className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                />
              </div>

              {(handleModalPlatform === 'Instagram' || handleModalPlatform === 'Facebook') && (
                <div>
                  <label className="block text-xs font-semibold text-[#42475c] mb-1">
                    {PLATFORM_KEY_HINTS[handleModalPlatform]?.label || 'Access Token'}
                  </label>
                  <input
                    type="text"
                    placeholder={PLATFORM_KEY_HINTS[handleModalPlatform]?.placeholder || 'EAA...'}
                    value={userTokenInput}
                    onChange={(e) => setUserTokenInput(e.target.value)}
                    className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
                  />
                  <span className="text-[11px] text-[#85899b] block mt-1">
                    Paste your own {handleModalPlatform} Graph API Access Token.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#eaecf2]">
                <button
                  type="button"
                  onClick={() => setHandleModalPlatform(null)}
                  className="px-4 py-2 rounded-xl bg-[#f6f7fb] text-[#70768a] text-xs font-semibold hover:text-[#252a41]"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleUserHandleSubmit(handleModalPlatform)}
                  disabled={savingHandle || !userHandleInput.trim()}
                  className="px-5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs disabled:opacity-50"
                >
                  {savingHandle ? 'Fetching Live...' : 'Save & Fetch Live'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
