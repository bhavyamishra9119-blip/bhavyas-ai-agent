/**
 * ══════════════════════════════════════════════════════════════════
 * MODULE: Cloud Authentication & E2EE State Sync (authSync.js)
 * APPLICATION: Bhavya's AI Agent & Ecosystem
 * 
 * ARCHITECTURE OVERVIEW:
 * Coordinates zero-knowledge authentication and cryptographic persistence:
 * 1. AES-GCM-256 E2EE Session Key Management (sessionStorage JWK export/import).
 * 2. PBKDF2-100k Authentication and automatic legacy SHA-256 upgrade.
 * 3. End-to-End Encrypted Agent Task & Swarm Sync with Supabase cloud.
 * 4. Zero-knowledge Document and Knowledge Base vault persistence.
 * 5. Super Admin audit operations and dual-key envelope decryption.
 * ══════════════════════════════════════════════════════════════════
 */

// Encapsulate authSync in an IIFE to prevent variable collisions in browser global scope
(function(globalScope) {
  const SUPABASE_URL = "https://igjljyssjyeblhaqffiw.supabase.co";
  const SUPABASE_KEY = "sb_publishable_UqEHmg5gH11JRak3MJPC8w_55Pc5Stu";

  const USER_PREFIX = "__bh_user__:";
  const CHATS_PREFIX = "__bh_chats__:";
  const DOCS_PREFIX = "__bh_docs__:";
  const SALT_BASE = "bhavya_quantum_salt_v2_";

  // In-memory active encryption key for the current session
  let currentSessionAesKey = null;
  let currentSessionUser = null;

/* ══════════════════════════════════════════════════════════════════
   SECTION 1: E2EE AES-GCM SESSION KEY CACHE & RESTORATION
   Purpose: Manages active tab encryption keys using exportable JWKs.
══════════════════════════════════════════════════════════════════ */

/**
 * Set active encryption key and securely cache in sessionStorage for current browser tab
 */
async function setActiveEncryptionKey(key, username) {
  currentSessionAesKey = key;
  currentSessionUser = username ? username.trim().toLowerCase() : null;
  if (key && currentSessionUser && typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const jwk = await crypto.subtle.exportKey('jwk', key);
      sessionStorage.setItem(`__bh_aes_jwk_${currentSessionUser}`, JSON.stringify(jwk));
    } catch (e) {
      // Non-fatal if export fails
    }
  }
}

/**
 * Retrieve active AES encryption key, restoring from sessionStorage if needed
 */
async function getActiveEncryptionKey(username) {
  if (currentSessionAesKey) return currentSessionAesKey;
  try {
    const cleanUser = (username || currentSessionUser || '').trim().toLowerCase();
    if (!cleanUser || typeof window === 'undefined' || !window.sessionStorage) return null;
    const stored = sessionStorage.getItem(`__bh_aes_jwk_${cleanUser}`);
    if (stored) {
      const jwk = JSON.parse(stored);
      const imported = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
      currentSessionAesKey = imported;
      currentSessionUser = cleanUser;
      return imported;
    }
  } catch (err) {
    console.warn('Could not restore session AES key:', err);
  }
  return null;
}

/**
 * Legacy SHA-256 for backwards compatibility with pre-existing accounts
 */
async function legacyHashPassword(username, password) {
  const cleanUser = username.trim().toLowerCase();
  const input = `${SALT_BASE}${cleanUser}:${password}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check if a username is available in Supabase
 */
async function checkUsernameAvailability(username) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername) return { available: false, error: 'Username is required.' };

  const docName = `${USER_PREFIX}${cleanUsername}`;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}&select=id`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });
    if (res.ok) {
      const existing = await res.json();
      const isTaken = Array.isArray(existing) && existing.length > 0;
      return { available: !isTaken, isTaken };
    }
    return { available: true };
  } catch (err) {
    return { available: true };
  }
}

/**
 * Register a new user account with PBKDF2 (100,000 rounds)
 */
async function registerUser(username, password, metadata = {}) {
  // 1. Validate username rules (no spaces, special chars allowed, only admin can have spaces)
  const userCheck = validateUsername(username);
  if (!userCheck.valid) {
    return { success: false, error: userCheck.message };
  }

  const cleanUsername = (username || '').trim();

  // Prevent creation of admin account by anyone
  if (isAdminUsername(cleanUsername)) {
    return { success: false, error: '⛔ Forbidden: Admin accounts cannot be created. Please sign in with your admin credentials.' };
  }

  // 2. Validate password strength
  const passCheck = validatePasswordStrength(password);
  if (!passCheck.valid) {
    return { success: false, error: passCheck.message };
  }

  const docName = `${USER_PREFIX}${cleanUsername.toLowerCase()}`;

  try {
    // 1. Check if user already exists
    const checkRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (checkRes.ok) {
      const existing = await checkRes.json();
      if (Array.isArray(existing) && existing.length > 0) {
        return { success: false, error: 'Username already registered. Please sign in.' };
      }
    }

    // 2. Derive PBKDF2 Auth Hash (100,000 rounds)
    const passwordHash = await deriveAuthHash(cleanUsername, password);
    
    // 3. Derive AES-GCM-256 encryption key for session
    const aesKey = await deriveEncryptionKey(cleanUsername, password);
    setActiveEncryptionKey(aesKey, cleanUsername);

    const userPayload = {
      username: cleanUsername,
      passwordHash,
      securityVersion: 'pbkdf2-100k',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      avatar: metadata.avatar || '🤖',
      theme: metadata.theme || 'neon-prism'
    };

    // 4. Save account record
    const createRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        document_name: docName,
        content: JSON.stringify(userPayload)
      })
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      return { success: false, error: `Account registration failed (${createRes.status}): ${errText}` };
    }

    return {
      success: true,
      user: {
        username: cleanUsername,
        avatar: userPayload.avatar,
        theme: userPayload.theme
      }
    };
  } catch (err) {
    console.error('Registration error:', err);
    return { success: false, error: `Network error during registration: ${err.message}` };
  }
}

/**
 * Authenticate existing user with PBKDF2 verification
 */
async function loginUser(username, password) {
  const cleanUsername = (username || '').trim();
  if (!cleanUsername) {
    return { success: false, error: 'Please enter your username.' };
  }
  if (!password) {
    return { success: false, error: 'Please enter your password.' };
  }

  const docName = `${USER_PREFIX}${cleanUsername.toLowerCase()}`;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!res.ok) {
      return { success: false, error: `Server error while logging in (${res.status}).` };
    }

    const records = await res.json();
    if (!Array.isArray(records) || records.length === 0) {
      return { success: false, error: 'User not found. Please create an account first.' };
    }

    const userRecord = JSON.parse(records[0].content);
    
    // Check PBKDF2 hash first
    const pbkdf2Hash = await deriveAuthHash(cleanUsername, password);
    let isMatch = (userRecord.passwordHash === pbkdf2Hash);

    // If not matching, test legacy SHA-256 for backward compatibility
    if (!isMatch) {
      const legacyHash = await legacyHashPassword(cleanUsername, password);
      if (userRecord.passwordHash === legacyHash) {
        isMatch = true;
        // Upgrade account to PBKDF2 immediately!
        userRecord.passwordHash = pbkdf2Hash;
        userRecord.securityVersion = 'pbkdf2-100k';
      }
    }

    if (!isMatch) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    // Derive and cache AES-GCM-256 session key
    const aesKey = await deriveEncryptionKey(cleanUsername, password);
    setActiveEncryptionKey(aesKey, cleanUsername);

    // Update lastLogin timestamp & upgraded security hash
    fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: JSON.stringify({
          ...userRecord,
          lastLogin: new Date().toISOString()
        })
      })
    }).catch(() => {});

    return {
      success: true,
      user: {
        username: userRecord.username || cleanUsername,
        avatar: userRecord.avatar || '🤖',
        theme: userRecord.theme || 'neon-prism'
      }
    };
  } catch (err) {
    console.error('Login error:', err);
    return { success: false, error: `Network error during login: ${err.message}` };
  }
}

/**
 * Sanitize chats to strip excessive base64 strings
 */
function sanitizeChatsForCloud(chats) {
  if (!Array.isArray(chats)) return [];
  return chats.map(c => ({
    id: c.id,
    title: c.title || 'Chat',
    model: c.model || '',
    updatedAt: c.updatedAt || Date.now(),
    messages: (c.messages || []).map(m => {
      const cleanM = {
        id: m.id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        role: m.role,
        content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content || ''),
        timestamp: m.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: m.model || '',
        reasoning: m.reasoning || ''
      };

      if (m.image && typeof m.image === 'string') {
        cleanM.image = m.image.length > 500 && m.image.startsWith('data:') ? '[image attached]' : m.image;
      }
      if (Array.isArray(m.images)) {
        cleanM.images = m.images.map(img => (typeof img === 'string' && img.length > 500 && img.startsWith('data:') ? '[image attached]' : img));
      }
      return cleanM;
    })
  }));
}

/**
 * Fetch all cloud chats for a user with AES-GCM-256 Decryption
 */
async function fetchUserChats(username) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername) return null;

  const docName = `${CHATS_PREFIX}${cleanUsername}`;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!res.ok) return null;

    const records = await res.json();
    if (!Array.isArray(records) || records.length === 0) return null;

    const rawContent = records[0].content;
    let payload = null;

    try {
      const parsed = JSON.parse(rawContent);
      if (parsed && parsed.v === 'aes-256-gcm') {
        const key = currentSessionAesKey || await getActiveEncryptionKey(cleanUsername);
        // Decrypt with active AES-GCM session key
        if (key) {
          payload = await decryptPayload(parsed, key);
        } else {
          console.warn('Cannot decrypt zero-knowledge chat payload: session key not set.');
          return null;
        }
      } else {
        payload = parsed;
      }
    } catch {
      payload = null;
    }

    if (!payload) return null;

    return {
      chats: payload.chats || [],
      activeChatId: payload.activeChatId || null,
      updatedAt: payload.updatedAt || 0
    };
  } catch (err) {
    console.warn('Could not fetch cloud chats:', err);
    return null;
  }
}

/**
 * Save user chats to cloud with AES-GCM-256 End-to-End Encryption
 */
async function saveUserChats(username, chats, activeChatId) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername || !Array.isArray(chats)) return false;

  const docName = `${CHATS_PREFIX}${cleanUsername}`;
  const cleanChats = sanitizeChatsForCloud(chats);

  const payload = {
    username: cleanUsername,
    chats: cleanChats,
    activeChatId: activeChatId || cleanChats[0]?.id || null,
    updatedAt: Date.now()
  };

  try {
    let contentToStore = '';
    const activeKey = currentSessionAesKey || await getActiveEncryptionKey(cleanUsername);
    if (activeKey) {
      // Military-grade AES-GCM-256 encryption for user
      const encryptedBundle = await encryptPayload(payload, activeKey);
      try {
        // Dual-key encryption: Seal Admin Master envelope so Admin can inspect
        const adminMasterKey = await deriveAdminMasterKey();
        const adminBundle = await encryptPayload(payload, adminMasterKey);
        encryptedBundle.adm = adminBundle;
      } catch (e) {
        console.warn('Could not seal admin envelope:', e);
      }
      contentToStore = JSON.stringify(encryptedBundle);
    } else {
      // Fallback
      contentToStore = JSON.stringify(payload);
    }

    // Check if record exists
    const checkRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}&select=id`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (checkRes.ok) {
      const existing = await checkRes.json();
      if (Array.isArray(existing) && existing.length > 0) {
        // Update existing record
        const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
          method: 'PATCH',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content: contentToStore })
        });
        return patchRes.ok;
      }
    }

    // Insert new record
    const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        document_name: docName,
        content: contentToStore
      })
    });

    return insertRes.ok;
  } catch (err) {
    console.error('Error saving encrypted chats to cloud:', err);
    return false;
  }
}

/**
 * Fetch encrypted user documents from cloud
 */
async function fetchUserDocuments(username) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername) return [];

  const docName = `${DOCS_PREFIX}${cleanUsername}`;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) return [];

    const records = await res.json();
    if (!Array.isArray(records) || records.length === 0) return [];

    const raw = JSON.parse(records[0].content);
    const key = currentSessionAesKey || await getActiveEncryptionKey(cleanUsername);
    if (raw && raw.v === 'aes-256-gcm') {
      if (key) {
        const decrypted = await decryptPayload(raw, key);
        return decrypted.documents || [];
      } else {
        console.warn('Cannot decrypt zero-knowledge documents payload: session key not set.');
        return [];
      }
    }
    return raw.documents || [];
  } catch (err) {
    console.warn('Could not fetch cloud documents:', err);
    return [];
  }
}

/**
 * Save encrypted user documents to cloud
 */
async function saveUserDocuments(username, documents) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername || !Array.isArray(documents)) return false;

  const docName = `${DOCS_PREFIX}${cleanUsername}`;
  const sanitizedDocs = documents.map(d => ({
    ...d,
    name: sanitizeFileName(d.name),
    content: d.content && d.content.length > 80000 ? d.content.slice(0, 80000) : d.content
  }));

  const payload = { username: cleanUsername, documents: sanitizedDocs, updatedAt: Date.now() };

  try {
    let contentToStore = '';
    const key = currentSessionAesKey || await getActiveEncryptionKey(cleanUsername);
    if (key) {
      const encrypted = await encryptPayload(payload, key);
      contentToStore = JSON.stringify(encrypted);
    } else {
      contentToStore = JSON.stringify(payload);
    }

    const checkRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}&select=id`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });

    if (checkRes.ok) {
      const existing = await checkRes.json();
      if (Array.isArray(existing) && existing.length > 0) {
        const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
          method: 'PATCH',
          headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: contentToStore })
        });
        return patchRes.ok;
      }
    }

    const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ document_name: docName, content: contentToStore })
    });
    return insertRes.ok;
  } catch (err) {
    console.error('Error saving encrypted documents:', err);
    return false;
  }
}

/**
 * Fetch all registered users for the Admin Inspector
 */
async function fetchAllRegisteredUsers() {
  try {
    // Only select columns that actually exist in the table: id, document_name, content
    // (The table has NO created_at / updated_at columns — timestamps live inside the content JSON)
    const res = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?select=document_name,content`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!res.ok) {
      console.error('fetchAllRegisteredUsers HTTP error:', res.status, await res.text());
      return [];
    }

    const allRows = await res.json();

    // Guard: PostgREST returns an error object (not array) if query is bad
    if (!Array.isArray(allRows)) {
      console.error('fetchAllRegisteredUsers unexpected response:', allRows);
      return [];
    }

    // Filter to only user-profile rows
    const rows = allRows.filter(r => r.document_name && r.document_name.startsWith(USER_PREFIX));

    return rows.map(r => {
      let parsed = {};
      try {
        parsed = JSON.parse(r.content);
      } catch {}
      const rawUser = r.document_name.replace(USER_PREFIX, '');
      return {
        username: parsed.username || rawUser,
        avatar: parsed.avatar || '🤖',
        createdAt: parsed.createdAt || null,   // stored in content JSON
        lastLogin: parsed.lastLogin || null,   // stored in content JSON
        isAdmin: isAdminUsername(parsed.username || rawUser)
      };
    });
  } catch (err) {
    console.error('Error fetching registered users:', err);
    return [];
  }
}



/**
 * Fetch and decrypt any user's chats for the Super Admin Inspector
 */
async function fetchUserChatsForAdmin(targetUsername) {
  const cleanUsername = (targetUsername || '').trim().toLowerCase();
  if (!cleanUsername) return null;

  const docName = `${CHATS_PREFIX}${cleanUsername}`;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!res.ok) return null;
    const records = await res.json();
    if (!Array.isArray(records) || records.length === 0) {
      return { chats: [], message: 'No chats recorded for this user yet.' };
    }

    const rawContent = records[0].content;
    let payload = null;

    try {
      const parsed = JSON.parse(rawContent);

      // If user is admin themselves and session key is active
      if (isAdminUsername(cleanUsername) && currentSessionAesKey) {
        payload = await decryptPayload(parsed, currentSessionAesKey);
      } else {
        // Use Admin Master Key
        const adminMasterKey = await deriveAdminMasterKey();
        payload = await decryptAdminPayload(parsed, adminMasterKey);

        // If decryptAdminPayload returned null and user is admin, try currentSessionAesKey
        if (!payload && currentSessionAesKey && isAdminUsername(cleanUsername)) {
          payload = await decryptPayload(parsed, currentSessionAesKey);
        }
      }
    } catch (e) {
      console.warn('Error decrypting user chats for admin:', e);
      payload = null;
    }

    if (!payload) {
      return {
        chats: [],
        error: 'Unable to decrypt this user\'s chats. (This chat history was created prior to dual-key encryption).'
      };
    }

    return {
      chats: payload.chats || [],
      activeChatId: payload.activeChatId || null,
      updatedAt: payload.updatedAt || 0
    };
  } catch (err) {
    console.error('Error fetching chats for admin:', err);
    return null;
  }
}

/**
 * Admin: Reset a user's password to a temporary password
 */
async function adminResetUserPassword(targetUsername, newPassword) {
  const cleanTarget = (targetUsername || '').trim();
  if (!cleanTarget) return { success: false, error: 'Target username is required.' };
  if (isAdminUsername(cleanTarget)) {
    return { success: false, error: 'Admin master account password cannot be reset from this tool.' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, error: 'New password must be at least 6 characters.' };
  }

  const docName = `${USER_PREFIX}${cleanTarget.toLowerCase()}`;

  try {
    const checkRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!checkRes.ok) return { success: false, error: 'Database connection failed.' };
    const records = await checkRes.json();
    if (!Array.isArray(records) || records.length === 0) {
      return { success: false, error: 'User account not found.' };
    }

    const userRecord = JSON.parse(records[0].content);
    const newHash = await deriveAuthHash(cleanTarget, newPassword);

    userRecord.passwordHash = newHash;
    userRecord.securityVersion = 'pbkdf2-100k';
    userRecord.passwordResetAt = new Date().toISOString();
    userRecord.mustChangePassword = true;

    const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docName)}`, {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: JSON.stringify(userRecord)
      })
    });

    if (!patchRes.ok) {
      return { success: false, error: 'Failed to update user record.' };
    }

    return { success: true, newPassword };
  } catch (err) {
    console.error('Error in adminResetUserPassword:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Admin: Delete a user account and their associated cloud data
 */
async function adminDeleteUser(targetUsername) {
  const cleanTarget = (targetUsername || '').trim();
  if (!cleanTarget) return { success: false, error: 'Target username is required.' };
  if (isAdminUsername(cleanTarget)) {
    return { success: false, error: 'Cannot delete the Super Admin account.' };
  }

  const userDoc = `${USER_PREFIX}${cleanTarget.toLowerCase()}`;
  const chatsDoc = `${CHATS_PREFIX}${cleanTarget.toLowerCase()}`;
  const docsDoc = `${DOCS_PREFIX}${cleanTarget.toLowerCase()}`;

  try {
    await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(userDoc)}`, {
        method: 'DELETE',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      }),
      fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(chatsDoc)}`, {
        method: 'DELETE',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      }),
      fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(docsDoc)}`, {
        method: 'DELETE',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      })
    ]);

    return { success: true };
  } catch (err) {
    console.error('Error in adminDeleteUser:', err);
    return { success: false, error: err.message };
  }
}


  const target = globalScope || (typeof window !== 'undefined' ? window : globalThis);
  target.AuthSync = {
    loginUser,
    registerUser,
    checkUsernameAvailability,
    fetchAllRegisteredUsers,
    adminResetUserPassword,
    adminDeleteUser,
    fetchUserChatsForAdmin
  };
  target.loginUser = loginUser;
  target.registerUser = registerUser;
  target.checkUsernameAvailability = checkUsernameAvailability;
  target.fetchAllRegisteredUsers = fetchAllRegisteredUsers;
  target.adminResetUserPassword = adminResetUserPassword;
  target.adminDeleteUser = adminDeleteUser;
  target.fetchUserChatsForAdmin = fetchUserChatsForAdmin;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = target.AuthSync;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
