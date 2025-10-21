import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { 
  Shield, 
  Users, 
  Coins, 
  Upload,
  TrendingUp,
  ArrowRight,
  Zap
} from 'lucide-react';

const Home: React.FC = () => {
  const features = [
    {
      icon: Shield,
      title: "Decentralized Verification",
      description: "Community-driven fact-checking without centralized authority"
    },
    {
      icon: Coins,
      title: "Staked Voting",
      description: "Economic incentives align fact-checkers through token staking"
    },
    {
      icon: Users,
      title: "Reputation System",
      description: "Build trust through performance-based reputation scoring"
    },
    {
      icon: Zap,
      title: "IPFS Storage",
      description: "Immutable storage for content and verification reports"
    }
  ];

  const stats = [
    { label: "Content Verified", value: "1,234", trend: "+12%" },
    { label: "Active Fact-Checkers", value: "456", trend: "+8%" },
    { label: "TRUST Staked", value: "789K", trend: "+15%" },
    { label: "Reports Generated", value: "2,345", trend: "+20%" }
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="text-center py-12">
        <Badge className="mb-4" variant="secondary">
          Powered by Polygon Blockchain
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl mb-4">
          Decentralized Fact-Checking
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          Join a community of verified fact-checkers to combat misinformation through 
          staked voting and earn rewards for accurate consensus.
        </p>
        <div className="flex gap-4 justify-center">
          <Link to="/submit">
            <Button size="lg" className="gap-2">
              <Upload className="h-4 w-4" />
              Submit Content
            </Button>
          </Link>
          <Link to="/queue">
            <Button size="lg" variant="outline" className="gap-2">
              Start Fact-Checking
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Stats Section */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardDescription>{stat.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <Badge variant="success" className="mt-1">
                <TrendingUp className="h-3 w-3 mr-1" />
                {stat.trend}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Features Section */}
      <section>
        <h2 className="text-3xl font-bold text-center mb-8">How It Works</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card key={index} className="text-center">
                <CardHeader>
                  <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Process Section */}
      <section className="bg-muted/50 rounded-lg p-8">
        <h2 className="text-3xl font-bold text-center mb-8">Fact-Checking Process</h2>
        <div className="max-w-3xl mx-auto">
          <ol className="relative border-l border-primary/30">
            <li className="mb-8 ml-4">
              <div className="absolute w-3 h-3 bg-primary rounded-full -left-1.5 border border-background"></div>
              <h3 className="font-semibold mb-1">1. Submit Content</h3>
              <p className="text-muted-foreground">
                Users upload content (images, videos, articles) for verification
              </p>
            </li>
            <li className="mb-8 ml-4">
              <div className="absolute w-3 h-3 bg-primary rounded-full -left-1.5 border border-background"></div>
              <h3 className="font-semibold mb-1">2. Stake & Vote</h3>
              <p className="text-muted-foreground">
                Verified fact-checkers stake TRUST tokens and vote on content validity
              </p>
            </li>
            <li className="mb-8 ml-4">
              <div className="absolute w-3 h-3 bg-primary rounded-full -left-1.5 border border-background"></div>
              <h3 className="font-semibold mb-1">3. Reach Consensus</h3>
              <p className="text-muted-foreground">
                Weighted voting determines the verdict based on staked amounts
              </p>
            </li>
            <li className="ml-4">
              <div className="absolute w-3 h-3 bg-primary rounded-full -left-1.5 border border-background"></div>
              <h3 className="font-semibold mb-1">4. Earn Rewards</h3>
              <p className="text-muted-foreground">
                Winners receive rewards from slashed stakes and protocol fees
              </p>
            </li>
          </ol>
        </div>
      </section>

      {/* CTA Section */}
      <section className="text-center py-12 border-t">
        <h2 className="text-3xl font-bold mb-4">Ready to Fight Misinformation?</h2>
        <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
          Join our community of fact-checkers and help build a more trustworthy internet.
        </p>
        <div className="flex gap-4 justify-center">
          <Link to="/account">
            <Button size="lg" variant="outline">
              Become a Fact-Checker
            </Button>
          </Link>
          <Link to="/docs">
            <Button size="lg" variant="ghost">
              Learn More
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
