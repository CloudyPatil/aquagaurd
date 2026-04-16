import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/shared/Button';
import { Input } from '../components/shared/Input';
import { authAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const [step, setStep] = useState<'identifier' | 'otp' | 'name'>('identifier');
  const [identifier, setIdentifier] = useState('');

  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const detectType = (value: string): 'email' | 'phone' => {
    if (value.includes('@')) return 'email';
    if (/^[6-9]\d{9}$/.test(value)) return 'phone';
    return 'email';
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const type = detectType(identifier);

      await authAPI.sendOTP(identifier, type);
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await authAPI.verifyOTP(identifier, otp, name || undefined);
      const { user, token, isNewUser } = response.data;

      if (isNewUser && !name) {
        setStep('name');
        setIsLoading(false);
        return;
      }

      login(user, token);
      navigate(user.role === 'CITIZEN' ? '/citizen/dashboard' : '/authority/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid OTP');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-8 h-8 bg-primary-500 rounded-full" />
          </div>
          <h1 className="text-3xl font-bold text-primary-600">AquaGuard</h1>
          <p className="text-gray-600 mt-2">Save every drop, together</p>
        </div>

        {step === 'identifier' && (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <Input
              label="Email or Phone Number"
              type="text"
              placeholder="Enter your email or phone"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              error={error}
              required
            />
            <Button type="submit" className="w-full" isLoading={isLoading}>
              Send OTP
            </Button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-sm text-gray-600">
                OTP sent to <strong>{identifier}</strong>
              </p>
              <button
                type="button"
                onClick={() => setStep('identifier')}
                className="text-sm text-primary-500 hover:underline mt-1"
              >
                Change
              </button>
            </div>

            <Input
              label="Enter OTP"
              type="text"
              placeholder="6-digit code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              error={error}
              maxLength={6}
              required
            />

            <Button type="submit" className="w-full" isLoading={isLoading}>
              Verify OTP
            </Button>

            <button
              type="button"
              onClick={handleSendOTP}
              className="w-full text-sm text-gray-600 hover:text-primary-500"
            >
              Resend OTP
            </button>
          </form>
        )}

        {step === 'name' && (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-sm text-gray-600">Welcome! Please enter your name</p>
            </div>

            <Input
              label="Your Name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={error}
              required
            />

            <Button type="submit" className="w-full" isLoading={isLoading}>
              Complete Signup
            </Button>
          </form>
        )}

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>By continuing, you agree to our</p>
          <a href="#" className="text-primary-500 hover:underline">Terms of Service</a>
          {' & '}
          <a href="#" className="text-primary-500 hover:underline">Privacy Policy</a>
        </div>
      </div>
    </div>
  );
};