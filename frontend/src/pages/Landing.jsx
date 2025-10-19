// src/pages/Landing.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, Sparkles, Timer, Target, BookOpen, BarChart3,
  CalendarCheck2, BrainCircuit, Zap, Rocket, Star, Lightbulb,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import heroBrainImage from "@/assets/hero-brain.jpg";
import floatingShapesImage from "@/assets/floating-shapes.jpg";

// Floating elements for background animation
const FloatingShape = ({ delay, size, Icon, position }) => (
  <div className={`absolute ${position} animate-float opacity-20`} style={{ animationDelay: `${delay}s` }}>
    <div className="glow-card rounded-full p-4" style={{ width: size, height: size }}>
      <Icon className="w-full h-full text-primary" />
    </div>
  </div>
);

// Morphing background blobs
const MorphingBlob = ({ className, delay }) => (
  <div className={`absolute rounded-full blur-3xl ${className} animate-blob opacity-30`} style={{ animationDelay: `${delay}s` }} />
);

const CREATIVE_FEATURES = [
  { icon: BrainCircuit, title: "Neural Planning", desc: "AI that learns your patterns and optimizes study flow", color: "from-primary to-primary-glow" },
  { icon: Zap,          title: "Lightning Sessions", desc: "Instant focus mode with biometric optimization",      color: "from-secondary to-secondary-glow" },
  { icon: Target,       title: "Precision Goals",    desc: "Micro-targets that compound into massive results",   color: "from-accent to-accent-glow" },
  { icon: Rocket,       title: "Momentum Engine",    desc: "Build unstoppable study streaks with gamification",  color: "from-primary to-accent" },
  { icon: TrendingUp,   title: "Performance Radar",  desc: "Real-time analytics that predict your peak hours",   color: "from-secondary to-primary" },
  { icon: Lightbulb,    title: "Insight Generator",  desc: "AI-powered study insights that unlock your potential", color: "from-accent to-secondary" },
];

export function Landing() {
  const navigate = useNavigate();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => setMousePosition({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-hidden">
      {/* cursor glow */}
      <div
        className="fixed pointer-events-none z-50 w-64 h-64 rounded-full bg-gradient-to-r from-primary/20 to-secondary/20 blur-3xl transition-all duration-300"
        style={{ left: mousePosition.x - 128, top: mousePosition.y - 128 }}
      />

      {/* blobs */}
      <MorphingBlob className="top-10 left-10 w-96 h-96 bg-gradient-to-r from-primary/30 to-secondary/30" delay={0} />
      <MorphingBlob className="top-1/2 right-10 w-80 h-80 bg-gradient-to-r from-accent/30 to-primary/30" delay={2} />
      <MorphingBlob className="bottom-10 left-1/3 w-72 h-72 bg-gradient-to-r from-secondary/30 to-accent/30" delay={4} />

      {/* floating icons */}
      <FloatingShape delay={0} size="60px" Icon={BookOpen}   position="top-20 left-20" />
      <FloatingShape delay={1} size="40px" Icon={Target}     position="top-40 right-32" />
      <FloatingShape delay={2} size="50px" Icon={BarChart3}  position="bottom-40 left-16" />
      <FloatingShape delay={3} size="35px" Icon={Timer}      position="bottom-20 right-24" />

      {/* nav */}
      <header className="relative z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-secondary animate-pulse-glow" />
              <Sparkles className="absolute inset-0 m-auto h-6 w-6 text-background" />
            </div>
            <div>
              <span className="text-xl font-bold text-gradient">StudyGenius</span>
              <div className="text-xs text-muted-foreground">Next-Gen Learning</div>
            </div>
          </div>
          <nav className="hidden gap-8 md:flex">
            <a href="#features" className="text-muted-foreground hover:text-primary transition-colors">Features</a>
            <a href="#preview" className="text-muted-foreground hover:text-primary transition-colors">Preview</a>
            <a href="#workflow" className="text-muted-foreground hover:text-primary transition-colors">Workflow</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link to="/login"><Button variant="outline" className="border-primary/30 hover:border-primary">Sign In</Button></Link>
            <Link to="/register"><Button className="hero-gradient text-background font-semibold px-6">Start Free <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative py-20 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                  <Star className="h-4 w-4 text-primary" />
                  <span className="text-sm text-primary font-medium">AI-Powered Study Revolution</span>
                </div>
                <h1 className="text-5xl lg:text-7xl font-bold leading-tight">
                  Your Brain's<br /><span className="text-gradient">New Superpower</span>
                </h1>
                <p className="text-xl text-muted-foreground leading-relaxed">
                  Transform chaotic study sessions into a precision learning machine. 
                  StudyGenius adapts to your mind, optimizes your time, and amplifies your results.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg" className="hero-gradient text-background font-semibold px-8 py-4 text-lg animate-pulse-glow" onClick={() => navigate("/register")}>
                  Unleash Your Potential <Rocket className="ml-2 h-5 w-5" />
                </Button>
                <Button size="lg" variant="outline" className="border-2 border-primary/30 hover:border-primary px-8 py-4 text-lg" onClick={() => navigate("/login")}>
                  See It In Action
                </Button>
              </div>

              <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-accent animate-pulse" />14-day neural adaptation period</div>
                <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-secondary animate-pulse" />No subscriptions, just results</div>
              </div>
            </div>

            <div className="relative">
              <div className="relative z-10">
                <img src={heroBrainImage} alt="AI Brain Visualization" className="w-full h-auto rounded-3xl shadow-2xl animate-float" />
                <div className="absolute inset-0 bg-gradient-to-t from-background/50 to-transparent rounded-3xl" />
              </div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-r from-accent to-primary rounded-full blur-xl opacity-60 animate-pulse" />
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-gradient-to-r from-secondary to-accent rounded-full blur-xl opacity-40 animate-pulse" />
            </div>
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="relative py-20 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">Features That<span className="text-gradient"> Rewire Success</span></h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">Each feature is engineered to multiply your learning velocity and compound your academic results.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {CREATIVE_FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <Card key={title} className="glow-card border-0 hover:scale-105 transition-all duration-300 relative overflow-hidden group">
                <CardContent className="p-8">
                  <div className="relative z-10">
                    <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-r ${color} mb-6`}><Icon className="h-8 w-8 text-background" /></div>
                    <h3 className="text-xl font-bold mb-3">{title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{desc}</p>
                  </div>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-l from-primary/10 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* preview */}
      <section id="preview" className="relative py-20 px-6 bg-muted/30">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">Your Command Center</h2>
            <p className="text-xl text-muted-foreground">A beautiful, intelligent dashboard that evolves with your learning journey.</p>
          </div>

          <div className="relative">
            <div className="glow-card rounded-3xl overflow-hidden border-2 border-primary/20">
              <div className="bg-gradient-to-r from-primary/5 to-secondary/5 p-6 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="flex gap-2">
                    <div className="h-3 w-3 rounded-full bg-red-500" />
                    <div className="h-3 w-3 rounded-full bg-yellow-500" />
                    <div className="h-3 w-3 rounded-full bg-green-500" />
                  </div>
                  <span className="text-sm text-muted-foreground">StudyGenius Dashboard</span>
                </div>
              </div>

              <div className="p-8 bg-gradient-to-br from-background to-muted/20">
                <div className="grid md:grid-cols-3 gap-6 mb-8">
                  <Card className="glow-card border-0">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div><p className="text-muted-foreground text-sm">Neural Efficiency</p><p className="text-3xl font-bold text-gradient">94%</p></div>
                        <div className="p-3 rounded-xl bg-gradient-to-r from-primary to-primary-glow"><BrainCircuit className="h-6 w-6 text-background" /></div>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full w-[94%] bg-gradient-to-r from-primary to-primary-glow animate-pulse" /></div>
                    </CardContent>
                  </Card>

                  <Card className="glow-card border-0">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div><p className="text-muted-foreground text-sm">Focus Streak</p><p className="text-3xl font-bold text-gradient">28 days</p></div>
                        <div className="p-3 rounded-xl bg-gradient-to-r from-secondary to-secondary-glow"><Zap className="h-6 w-6 text-background" /></div>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: 14 }).map((_, i) => (
                          <div key={i} className={`flex-1 h-8 rounded ${i % 4 === 0 ? 'bg-secondary' : i % 2 === 0 ? 'bg-secondary/60' : 'bg-secondary/30'}`} />
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="glow-card border-0">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div><p className="text-muted-foreground text-sm">Week Goal</p><p className="text-3xl font-bold text-gradient">85%</p></div>
                        <div className="p-3 rounded-xl bg-gradient-to-r from-accent to-accent-glow"><Target className="h-6 w-6 text-background" /></div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm"><span>Math Analysis</span><span>12/15h</span></div>
                        <div className="h-2 bg-muted rounded-full"><div className="h-full w-4/5 bg-gradient-to-r from-accent to-accent-glow rounded-full" /></div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="relative">
                  <img src={floatingShapesImage} alt="Data Visualization" className="w-full h-48 object-cover rounded-2xl opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent rounded-2xl" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-lg font-semibold mb-1">Real-time Performance Analytics</p>
                    <p className="text-muted-foreground text-sm">Track your cognitive patterns and optimize peak performance windows</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* workflow */}
      <section id="workflow" className="relative py-20 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">The <span className="text-gradient">Genius Workflow</span></h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">A simple 3-step process that transforms how your brain processes and retains information.</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-12">
            {[
              { step: "01", title: "Neural Mapping",       desc: "AI analyzes your learning patterns, energy cycles, and cognitive preferences to create your unique study DNA.", icon: BrainCircuit,   color: "from-primary to-primary-glow" },
              { step: "02", title: "Adaptive Scheduling",  desc: "Your personalized study sessions are automatically optimized for peak performance and maximum retention.",   icon: CalendarCheck2, color: "from-secondary to-secondary-glow" },
              { step: "03", title: "Compound Growth",      desc: "Track micro-improvements that compound into dramatic results. Watch your academic performance soar.",       icon: TrendingUp,     color: "from-accent to-accent-glow" },
            ].map(({ step, title, desc, icon: Icon, color }) => (
              <Card key={step} className="glow-card border-0 relative overflow-hidden group">
                <CardContent className="p-8">
                  <div className="relative z-10">
                    <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-r ${color} mb-6`}><Icon className="h-8 w-8 text-background" /></div>
                    <div className="text-4xl font-bold text-muted-foreground/30 mb-2">{step}</div>
                    <h3 className="text-2xl font-bold mb-4">{title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{desc}</p>
                  </div>
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-l from-primary/5 to-transparent rounded-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* bottom CTA */}
      <section className="relative py-20 px-6 bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-4xl lg:text-6xl font-bold mb-6">Ready to <span className="text-gradient">Unlock Your Genius</span>?</h2>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed">Join thousands of students who've transformed their academic performance with AI-powered precision learning.</p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Button size="lg" className="hero-gradient text-background font-bold px-12 py-6 text-xl animate-pulse-glow" onClick={() => navigate("/register")}>
              Start Your Transformation <Rocket className="ml-3 h-6 w-6" />
            </Button>
            <Button size="lg" variant="outline" className="border-2 border-primary/30 hover:border-primary px-12 py-6 text-xl" onClick={() => navigate("/login")}>
              Watch Demo <ArrowRight className="ml-3 h-6 w-6" />
            </Button>
          </div>
        </div>
      </section>

      {/* footer */}
      <footer className="border-t border-border/50 bg-background/80 backdrop-blur py-12 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-4 mb-4 md:mb-0">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary to-secondary" />
              <div><span className="text-xl font-bold text-gradient">StudyGenius</span><div className="text-xs text-muted-foreground">Amplify Your Mind</div></div>
            </div>
            <div className="text-muted-foreground text-sm">© {new Date().getFullYear()} StudyGenius. Engineered for excellence.</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
