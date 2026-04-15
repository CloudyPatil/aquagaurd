import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, TrendingUp, Users, Award, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '../components/shared/Button';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      {/* Hero Section */}
      <header className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <nav className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-4xl">💧</div>
            <div>
              <h1 className="text-2xl font-bold">AquaGuard</h1>
              <p className="text-xs text-primary-200">Smart Water Leak Management</p>
            </div>
          </div>
          <Button 
            onClick={() => navigate('/login')}
            variant="secondary"
            className="bg-white text-primary-600 hover:bg-gray-100"
          >
            Login / Signup
          </Button>
        </nav>

        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <h2 className="text-5xl font-bold mb-6">
            Save Every Drop,<br />Together
          </h2>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            India loses ₹7,000 crores annually to water leaks. Join AquaGuard to report leaks, 
            earn rewards, and help save millions of liters of water.
          </p>
          <div className="flex gap-4 justify-center">
            <Button 
              onClick={() => navigate('/login')}
              className="bg-white text-primary-600 hover:bg-gray-100 text-lg px-8 py-4"
            >
              Get Started Free
            </Button>
            <Button 
              onClick={() => {
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
              }}
              variant="secondary"
              className="bg-primary-700 hover:bg-primary-800 text-lg px-8 py-4"
            >
              Learn More
            </Button>
          </div>
        </div>
      </header>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 -mt-16 relative z-10">
        <div className="bg-white rounded-2xl shadow-xl p-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-primary-600 mb-2">₹7,000 Cr</div>
            <div className="text-gray-600 text-sm">Annual Water Loss</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-green-600 mb-2">30 Min</div>
            <div className="text-gray-600 text-sm">Avg Response Time</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-orange-600 mb-2">2.5M L</div>
            <div className="text-gray-600 text-sm">Water Saved</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-purple-600 mb-2">10K+</div>
            <div className="text-gray-600 text-sm">Active Citizens</div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="max-w-7xl mx-auto px-4 py-20">
        <h3 className="text-4xl font-bold text-center mb-4">How It Works</h3>
        <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
          Report water leaks in just 3 simple steps and help your community save water
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Droplets className="text-blue-600" size={32} />
            </div>
            <h4 className="text-xl font-bold mb-3">1. Report Leak</h4>
            <p className="text-gray-600">
              Snap a photo of the leak, add location, and submit in under 30 seconds
            </p>
          </div>

          <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="text-green-600" size={32} />
            </div>
            <h4 className="text-xl font-bold mb-3">2. Earn Points</h4>
            <p className="text-gray-600">
              Get 10 points per report, 5 per upvote, and climb the leaderboard
            </p>
          </div>

          <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="text-purple-600" size={32} />
            </div>
            <h4 className="text-xl font-bold mb-3">3. Track Impact</h4>
            <p className="text-gray-600">
              Watch real-time updates as authorities fix leaks and water is saved
            </p>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-4">
          <h3 className="text-4xl font-bold text-center mb-12">Why AquaGuard?</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-primary-600" size={24} />
                </div>
              </div>
              <div>
                <h4 className="font-bold text-lg mb-2">AI-Powered Detection</h4>
                <p className="text-gray-600">
                  EXIF validation, GPS verification, and smart clustering prevent fraud
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Users className="text-green-600" size={24} />
                </div>
              </div>
              <div>
                <h4 className="font-bold text-lg mb-2">Community Driven</h4>
                <p className="text-gray-600">
                  Citizens validate reports through upvotes and comments
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Droplets className="text-orange-600" size={24} />
                </div>
              </div>
              <div>
                <h4 className="font-bold text-lg mb-2">Real-time Tracking</h4>
                <p className="text-gray-600">
                  Monitor leak status from reported to resolved with live updates
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Award className="text-yellow-600" size={24} />
                </div>
              </div>
              <div>
                <h4 className="font-bold text-lg mb-2">Gamification</h4>
                <p className="text-gray-600">
                  Earn badges, climb leaderboards, and become a Water Warrior
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Statement */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-8">
          <div className="flex items-start gap-4 mb-6">
            <AlertCircle className="text-red-600 flex-shrink-0" size={32} />
            <div>
              <h3 className="text-2xl font-bold text-red-800 mb-2">The Water Crisis</h3>
              <p className="text-red-700">
                India loses <strong>₹7,000 crores annually</strong> to water leakage. 
                A single major leak wastes <strong>₹45,000/month</strong>. 
                Meanwhile, <strong>2.8 crore people</strong> lack access to clean water.
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-white p-4 rounded-lg">
              <div className="text-2xl font-bold text-red-600 mb-1">40%</div>
              <div className="text-sm text-gray-600">Water Loss in Distribution</div>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <div className="text-2xl font-bold text-red-600 mb-1">7 Days</div>
              <div className="text-sm text-gray-600">Average Response Time</div>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <div className="text-2xl font-bold text-red-600 mb-1">15,000 L</div>
              <div className="text-sm text-gray-600">Wasted Per Leak Daily</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h3 className="text-4xl font-bold mb-6">
            Join the Movement
          </h3>
          <p className="text-xl text-primary-100 mb-8">
            Every drop saved counts. Start reporting leaks today and make a real impact.
          </p>
          <Button 
            onClick={() => navigate('/login')}
            className="bg-white text-primary-600 hover:bg-gray-100 text-lg px-10 py-4"
          >
            Get Started - It's Free
          </Button>
          <p className="text-sm text-primary-200 mt-4">
            No credit card required • Takes less than 30 seconds
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="text-3xl">💧</div>
            <span className="text-xl font-bold text-white">AquaGuard</span>
          </div>
          <p className="text-sm mb-4">
            Smart Water Leak Management System
          </p>
          <p className="text-xs text-gray-500">
            © 2024 AquaGuard. Built for saving every drop.
          </p>
        </div>
      </footer>
    </div>
  );
};