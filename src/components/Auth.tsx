import React, { useState, useMemo } from 'react';
import { useStore } from '../store';
import { Ticket, UserPlus, Eye, EyeOff, LogIn } from 'lucide-react';

export function AuthPage() {
  const { allUsers, login, signup, showToast } = useStore();
  const [isLogin, setIsLogin] = useState(true);
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [loginUser, setLoginUser] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupUser, setSignupUser] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');

  const loginUsers = useMemo(() => allUsers.filter(u => u.hasPassword), [allUsers]);
  const signupUsers = useMemo(() => allUsers.filter(u => !u.hasPassword), [allUsers]);
  const selectedSignup = useMemo(() => allUsers.find(u => u.User === signupUser), [allUsers, signupUser]);

  React.useEffect(() => {
    if (selectedSignup) {
      setSignupEmail(selectedSignup.Email || '');
      setSignupPhone(selectedSignup.Phone || '');
    }
  }, [selectedSignup]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await login(loginUser, loginPassword);
    setSubmitting(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupPassword !== signupConfirm) { showToast('Passwords do not match', 'error'); return; }
    setSubmitting(true);
    const ok = await signup({ user: signupUser, email: signupEmail, phone: signupPhone, password: signupPassword });
    setSubmitting(false);
    if (ok) { setIsLogin(true); setSignupUser(''); setSignupEmail(''); setSignupPhone(''); setSignupPassword(''); setSignupConfirm(''); }
  };

  const inputCls = 'w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition';
  const btnCls = 'w-full py-3 rounded-xl font-semibold text-white transition flex items-center justify-center gap-2 disabled:opacity-50';

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${isLogin ? 'bg-gradient-to-br from-blue-50 via-white to-indigo-50' : 'bg-gradient-to-br from-emerald-50 via-white to-teal-50'}`}>
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md animate-scale-in">
        {isLogin ? (
          <>
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Ticket className="text-white" size={36} />
              </div>
              <h1 className="text-2xl font-bold text-gray-800">CR Ticket System</h1>
              <p className="text-gray-500 mt-1">Sign in to your account</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select User</label>
                <select value={loginUser} onChange={e => setLoginUser(e.target.value)} className={`${inputCls} bg-white`} required>
                  <option value="">Select your name...</option>
                  {loginUsers.map(u => <option key={u.User} value={u.User}>{u.User} ({u.UserType})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input type={showPwd ? 'text' : 'password'} value={loginPassword} onChange={e => setLoginPassword(e.target.value)}
                    className={inputCls + ' pr-10'} placeholder="Enter password" required />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600">
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={submitting}
                className={`${btnCls} bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700`}>
                {submitting ? <span className="loader !w-5 !h-5 !border-2" /> : <><LogIn size={18} /> Sign In</>}
              </button>
            </form>
            <p className="mt-6 text-center text-gray-600">New user?{' '}
              <button onClick={() => { setIsLogin(false); setShowPwd(false); }} className="text-blue-600 font-semibold hover:underline">Sign Up</button>
            </p>
          </>
        ) : (
          <>
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <UserPlus className="text-white" size={36} />
              </div>
              <h1 className="text-2xl font-bold text-gray-800">Create Account</h1>
              <p className="text-gray-500 mt-1">Complete your profile</p>
            </div>
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select User</label>
                <select value={signupUser} onChange={e => setSignupUser(e.target.value)} className={`${inputCls} bg-white`} required>
                  <option value="">Select your name...</option>
                  {signupUsers.map(u => <option key={u.User} value={u.User}>{u.User} ({u.UserType})</option>)}
                </select>
              </div>
              {signupUser && selectedSignup && (
                <div><label className="block text-sm font-medium text-gray-700 mb-1">User Type</label>
                  <input type="text" value={selectedSignup.UserType} readOnly className={`${inputCls} bg-gray-50 text-gray-500`} /></div>
              )}
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={signupEmail} onChange={e => setSignupEmail(e.target.value)} className={`${inputCls} focus:ring-emerald-500`} placeholder="Enter email" required /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input type="tel" value={signupPhone} onChange={e => setSignupPhone(e.target.value)} className={`${inputCls} focus:ring-emerald-500`} placeholder="Enter phone number" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input type={showPwd ? 'text' : 'password'} value={signupPassword} onChange={e => setSignupPassword(e.target.value)}
                    className={`${inputCls} focus:ring-emerald-500 pr-10`} placeholder="Create password" required />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-3.5 text-gray-400">
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                <input type="password" value={signupConfirm} onChange={e => setSignupConfirm(e.target.value)}
                  className={`${inputCls} focus:ring-emerald-500`} placeholder="Confirm password" required /></div>
              <button type="submit" disabled={submitting}
                className={`${btnCls} bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700`}>
                {submitting ? <span className="loader !w-5 !h-5 !border-2" /> : <><UserPlus size={18} /> Create Account</>}
              </button>
            </form>
            <p className="mt-6 text-center text-gray-600">Already have an account?{' '}
              <button onClick={() => { setIsLogin(true); setShowPwd(false); }} className="text-emerald-600 font-semibold hover:underline">Sign In</button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
