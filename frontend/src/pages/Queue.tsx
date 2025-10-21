import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Content, ContentStatus } from '../contracts/types';
import {
  Clock,
  Users,
  Coins,
  FileText,
  FileImage,
  FileVideo,
  Link2,
  AlertCircle,
  Shield,
  Loader2
} from 'lucide-react';

interface QueueItem extends Content {
  participantCount?: number;
  quorumProgress?: number;
}

const Queue: React.FC = () => {
  const { account, contractService } = useWeb3();
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (contractService) {
      fetchQueueData();
    }
  }, [contractService]);

  const fetchQueueData = async () => {
    if (!contractService) return;

    try {
      setLoading(true);
      const pendingIds = await contractService.getPendingContent();
      
      const items: QueueItem[] = [];
      for (const id of pendingIds) {
        const content = await contractService.getContent(id);
        
        // Calculate additional metrics
        const totalVotes = content.trueVotes + content.falseVotes;
        const participantCount = Math.floor(Number(totalVotes) / Number(await contractService.getMinStake()));
        const quorumProgress = Math.min(100, (Number(totalVotes) / (10 * Number(await contractService.getMinStake()))) * 100);
        
        items.push({
          ...content,
          participantCount,
          quorumProgress
        });
      }
      
      setQueueItems(items);
    } catch (err) {
      console.error('Failed to fetch queue data:', err);
      setError('Failed to load queue data');
    } finally {
      setLoading(false);
    }
  };

  const getContentIcon = (ipfsHash: string) => {
    // Determine content type from IPFS hash or metadata
    // For now, default to FileText
    return FileText;
  };

  const getTimeRemaining = (endTime: number) => {
    const now = Math.floor(Date.now() / 1000);
    const diff = endTime - now;
    
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    return `${hours}h ${minutes}m`;
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTokenAmount = (amount: bigint) => {
    if (!contractService) return '0';
    return parseFloat(contractService.formatTokenAmount(amount)).toFixed(2);
  };

  const getQuorumColor = (progress: number) => {
    if (progress >= 80) return 'bg-green-500';
    if (progress >= 50) return 'bg-yellow-500';
    return 'bg-orange-500';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Fact-Check Queue</h1>
        <p className="text-muted-foreground mt-2">
          Review and vote on pending content that needs verification
        </p>
      </div>

      {!account ? (
        <Card>
          <CardContent className="flex flex-col items-center py-8">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Connect your wallet to participate in fact-checking
            </p>
            <p className="text-sm text-muted-foreground text-center mt-2">
              You need a FactChecker SBT to vote on content
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Loading State */}
          {loading && (
            <Card>
              <CardContent className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading queue...</span>
              </CardContent>
            </Card>
          )}

          {/* Error State */}
          {error && (
            <Card>
              <CardContent className="flex flex-col items-center py-8">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <p className="text-destructive">{error}</p>
                <Button variant="outline" onClick={fetchQueueData} className="mt-4">
                  Try Again
                </Button>
              </CardContent>
            </Card>
          )}

          {!loading && !error && (
            <>
              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Active Reviews</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{queueItems.length}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total Staked</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {queueItems.reduce((sum, item) => sum + Number(formatTokenAmount(item.totalStaked)), 0).toFixed(2)} TRUST
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Active Fact-Checkers</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {queueItems.reduce((sum, item) => sum + (item.participantCount || 0), 0)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Queue Items */}
              <div className="space-y-4">
                {queueItems.map((item) => {
                  const ContentIcon = getContentIcon(item.ipfsHash);
                  
                  return (
                    <Card key={item.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                              <ContentIcon className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1">
                              <CardTitle className="text-lg">
                                Content #{item.id} - {item.ipfsHash.slice(0, 10)}...
                              </CardTitle>
                              <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                                <span>Submitted by {formatAddress(item.submitter)}</span>
                                <span>•</span>
                                <span>{new Date(item.timestamp * 1000).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                          <Badge variant="outline" className="ml-2">
                            <Clock className="h-3 w-3 mr-1" />
                            {getTimeRemaining(item.votingDeadline)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {/* Quorum Progress */}
                          <div>
                            <div className="flex justify-between text-sm mb-2">
                              <span className="text-muted-foreground">Participation</span>
                              <span className="font-semibold">{item.quorumProgress?.toFixed(1) || 0}%</span>
                            </div>
                            <div className="h-2 bg-secondary rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${getQuorumColor(item.quorumProgress || 0)}`}
                                style={{ width: `${item.quorumProgress || 0}%` }}
                              />
                            </div>
                          </div>

                          {/* Stats */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1">
                                <Coins className="h-4 w-4 text-muted-foreground" />
                                <span>{formatTokenAmount(item.totalStaked)} TRUST</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                <span>{item.participantCount || 0} voters</span>
                              </div>
                              <div className="flex items-center gap-1 text-green-600">
                                <span>✓ {formatTokenAmount(item.trueVotes)}</span>
                              </div>
                              <div className="flex items-center gap-1 text-red-600">
                                <span>✗ {formatTokenAmount(item.falseVotes)}</span>
                              </div>
                            </div>
                            
                            <Link to={`/content/${item.id}`}>
                              <Button size="sm" className="gap-2">
                                <Shield className="h-4 w-4" />
                                Review & Vote
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {queueItems.length === 0 && (
                <Card>
                  <CardContent className="flex flex-col items-center py-12">
                    <Shield className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-lg font-semibold">No content in queue</p>
                    <p className="text-muted-foreground text-center mt-2">
                      Check back later for new content that needs fact-checking
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Queue;
