import React, { useState } from 'react';
import { useWeb3 } from '../contexts/Web3Context';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { 
  Upload, 
  FileImage, 
  FileVideo, 
  FileText, 
  Link2,
  AlertCircle,
  Loader2,
  CheckCircle
} from 'lucide-react';

enum ContentType {
  Text,
  Image,
  Video,
  Link
}

const Submit: React.FC = () => {
  const { account, signer } = useWeb3();
  const [contentType, setContentType] = useState<ContentType>(ContentType.Link);
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);

  const contentTypes = [
    { type: ContentType.Link, label: 'Article/Link', icon: Link2 },
    { type: ContentType.Image, label: 'Image', icon: FileImage },
    { type: ContentType.Video, label: 'Video', icon: FileVideo },
    { type: ContentType.Text, label: 'Text', icon: FileText },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!account || !signer) {
      alert('Please connect your wallet first');
      return;
    }

    setIsSubmitting(true);
    
    try {
      // TODO: Upload to IPFS
      // TODO: Call ContentRegistry contract
      
      // Simulate transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      setTxHash('0x' + Math.random().toString(36).substring(7));
      
      // Reset form
      setUrl('');
      setFile(null);
      setDescription('');
    } catch (error) {
      console.error('Submission failed:', error);
      alert('Failed to submit content');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submissionFee = '0.01'; // MATIC

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Submit Content for Fact-Checking</h1>
        <p className="text-muted-foreground mt-2">
          Upload content that needs verification. A small fee is required to prevent spam.
        </p>
      </div>

      {!account ? (
        <Card>
          <CardContent className="flex flex-col items-center py-8">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Please connect your wallet to submit content for fact-checking
            </p>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Content Type Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Content Type</CardTitle>
              <CardDescription>
                Select the type of content you want to submit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {contentTypes.map(({ type, label, icon: Icon }) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setContentType(type)}
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      contentType === type
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-muted-foreground'
                    }`}
                  >
                    <Icon className="h-8 w-8 mx-auto mb-2" />
                    <span className="text-sm">{label}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Content Input */}
          <Card>
            <CardHeader>
              <CardTitle>Content Details</CardTitle>
              <CardDescription>
                Provide the content or link you want to be fact-checked
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {contentType === ContentType.Link ? (
                <div className="space-y-2">
                  <Label htmlFor="url">URL</Label>
                  <Input
                    id="url"
                    type="url"
                    placeholder="https://example.com/article"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    required
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="file">Upload File</Label>
                  <div className="border-2 border-dashed rounded-lg p-6 text-center">
                    <input
                      id="file"
                      type="file"
                      className="hidden"
                      onChange={handleFileChange}
                      accept={
                        contentType === ContentType.Image
                          ? 'image/*'
                          : contentType === ContentType.Video
                          ? 'video/*'
                          : '*'
                      }
                    />
                    <label
                      htmlFor="file"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                      {file ? (
                        <p className="text-sm">{file.name}</p>
                      ) : (
                        <>
                          <p className="text-sm text-muted-foreground">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Max file size: 100MB
                          </p>
                        </>
                      )}
                    </label>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="description">
                  Description (Optional)
                </Label>
                <textarea
                  id="description"
                  className="w-full min-h-[100px] px-3 py-2 border rounded-md"
                  placeholder="Provide additional context about this content..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Submission Fee */}
          <Card>
            <CardHeader>
              <CardTitle>Submission Fee</CardTitle>
              <CardDescription>
                A small fee is required to prevent spam and incentivize fact-checkers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span>Required Fee:</span>
                <Badge variant="secondary" className="text-lg px-3 py-1">
                  {submissionFee} MATIC
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Success Message */}
          {txHash && (
            <Card className="border-green-500 bg-green-50 dark:bg-green-950">
              <CardContent className="flex items-center space-x-2 py-4">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div className="flex-1">
                  <p className="font-semibold">Content Submitted Successfully!</p>
                  <p className="text-sm text-muted-foreground">
                    Transaction: {txHash}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitting || (!url && !file)}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Submit for Fact-Checking
              </>
            )}
          </Button>
        </form>
      )}
    </div>
  );
};

export default Submit;
