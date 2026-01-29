import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { migrateUsers } from '@/scripts/migrateData';
import { Database, CheckCircle, XCircle, Loader2 } from 'lucide-react';

const MigrateData = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; count?: number; error?: any } | null>(null);

  const handleMigration = async () => {
    setIsLoading(true);
    setResult(null);
    
    try {
      const migrationResult = await migrateUsers();
      setResult(migrationResult);
    } catch (error) {
      setResult({ success: false, error });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Database className="w-8 h-8 text-accent" />
            <div>
              <CardTitle className="text-2xl">Firebase Data Migration</CardTitle>
              <CardDescription>
                Push mock user data to Firestore database
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <h3 className="font-semibold">What this does:</h3>
            <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
              <li>Uploads all mock users to Firestore <code className="text-xs bg-muted px-1 py-0.5 rounded">users</code> collection</li>
              <li>Creates 7 user profiles with skills, ratings, and bio</li>
              <li>Initializes the database for testing</li>
              <li>Safe to run multiple times (will overwrite existing data)</li>
            </ul>
          </div>

          <Button
            onClick={handleMigration}
            disabled={isLoading}
            size="lg"
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Migrating Data...
              </>
            ) : (
              <>
                <Database className="w-5 h-5 mr-2" />
                Start Migration
              </>
            )}
          </Button>

          {result && (
            <Alert variant={result.success ? 'default' : 'destructive'}>
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
                <AlertDescription className="flex-1">
                  {result.success ? (
                    <div className="space-y-2">
                      <p className="font-semibold">Migration successful! 🎉</p>
                      <p>{result.count} users added to Firestore.</p>
                      <p className="text-sm">Check your Firebase Console to verify.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-semibold">Migration failed</p>
                      <p className="text-sm font-mono">{String(result.error)}</p>
                    </div>
                  )}
                </AlertDescription>
              </div>
            </Alert>
          )}

          <div className="pt-4 border-t">
            <h4 className="font-semibold mb-2 text-sm">Next Steps:</h4>
            <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
              <li>Run the migration</li>
              <li>Check Firebase Console → Firestore Database</li>
              <li>Verify users collection exists with 7 documents</li>
              <li>Proceed to Phase 2 - Authentication</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MigrateData;
