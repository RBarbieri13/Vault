import React, { useState, useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useApp } from '@/lib/store';
import { TOOL_TYPES, Tool } from '@/lib/data';
import { useUrlAnalysis } from '@/hooks/use-url-analysis';
import { CategoryPicker } from './CategoryPicker';
import {
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Link2,
  Brain,
  X,
  Plus,
} from 'lucide-react';

// Step 1 schema - "What"
const step1Schema = z.object({
  url: z.string().url('Must be a valid URL'),
  name: z.string().min(1, 'Name is required'),
  type: z.string().min(1, 'Type is required'),
  categoryId: z.string().min(1, 'Category is required'),
});

// Step 2 schema - "Understand"
const step2Schema = z.object({
  whatItIs: z.string().optional(),
  capabilities: z.array(z.string()).optional(),
  bestFor: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

interface AddToolWizardProps {
  isOpen: boolean;
  onClose: () => void;
  toolToEdit?: Tool;
}

export function AddToolWizard({ isOpen, onClose, toolToEdit }: AddToolWizardProps) {
  const { state, apiMutations } = useApp();
  const { analyze, isAnalyzing, error: analysisError, reset: resetAnalysis } = useUrlAnalysis();
  const [step, setStep] = useState(1);
  const [analysisStatus, setAnalysisStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [aiConfidence, setAiConfidence] = useState<number | null>(null);

  // Step 1 form
  const step1Form = useForm({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      url: toolToEdit?.url || '',
      name: toolToEdit?.name || '',
      type: toolToEdit?.type || '',
      categoryId: toolToEdit?.categoryId || state.categories[0]?.id || '',
    },
  });

  // Step 2 form
  const step2Form = useForm({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      whatItIs: toolToEdit?.whatItIs || '',
      capabilities: toolToEdit?.capabilities || [],
      bestFor: toolToEdit?.bestFor || [],
      tags: toolToEdit?.tags || [],
      constraints: toolToEdit?.constraints || [],
      notes: toolToEdit?.notes || '',
    },
  });

  // Temporary inputs for adding items
  const [newCapability, setNewCapability] = useState('');
  const [newBestFor, setNewBestFor] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newConstraint, setNewConstraint] = useState('');

  // Reset forms when dialog opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setAnalysisStatus('idle');
      setAiConfidence(null);
      resetAnalysis();

      step1Form.reset({
        url: toolToEdit?.url || '',
        name: toolToEdit?.name || '',
        type: toolToEdit?.type || '',
        categoryId: toolToEdit?.categoryId || state.categories[0]?.id || '',
      });

      step2Form.reset({
        whatItIs: toolToEdit?.whatItIs || '',
        capabilities: toolToEdit?.capabilities || [],
        bestFor: toolToEdit?.bestFor || [],
        tags: toolToEdit?.tags || [],
        constraints: toolToEdit?.constraints || [],
        notes: toolToEdit?.notes || '',
      });
    }
  }, [isOpen, toolToEdit, state.categories, resetAnalysis, step1Form, step2Form]);

  // Handle URL analysis
  const handleAnalyze = useCallback(async () => {
    const url = step1Form.getValues('url');
    if (!url || !url.startsWith('http')) return;

    setAnalysisStatus('idle');
    const result = await analyze(url);

    if (result?.success) {
      const { data } = result;

      // Update Step 1 fields
      if (data.name) step1Form.setValue('name', data.name, { shouldValidate: true });
      if (data.type) step1Form.setValue('type', data.type, { shouldValidate: true });
      if (data.categoryId && state.categories.some(c => c.id === data.categoryId)) {
        step1Form.setValue('categoryId', data.categoryId, { shouldValidate: true });
      }

      // Update Step 2 fields
      if (data.whatItIs) step2Form.setValue('whatItIs', data.whatItIs);
      if (data.capabilities) step2Form.setValue('capabilities', data.capabilities);
      if (data.bestFor) step2Form.setValue('bestFor', data.bestFor);
      if (data.tags) step2Form.setValue('tags', data.tags);
      // constraints and aiConfidence may not be provided by the API
      step2Form.setValue('constraints', []);

      setAiConfidence(75); // Default confidence
      setAnalysisStatus('success');
    } else {
      setAnalysisStatus('error');
    }
  }, [analyze, step1Form, step2Form, state.categories]);

  // Navigate to step 2
  const handleNextStep = useCallback(async () => {
    const isValid = await step1Form.trigger();
    if (isValid) {
      setStep(2);
    }
  }, [step1Form]);

  // Go back to step 1
  const handlePrevStep = useCallback(() => {
    setStep(1);
  }, []);

  // Submit the tool
  const handleSubmit = useCallback(async () => {
    const step1Data = step1Form.getValues();
    const step2Data = step2Form.getValues();

    try {
      const toolData = {
        name: step1Data.name,
        url: step1Data.url,
        type: step1Data.type,
        categoryId: step1Data.categoryId,
        whatItIs: step2Data.whatItIs || '',
        capabilities: step2Data.capabilities || [],
        bestFor: step2Data.bestFor || [],
        tags: step2Data.tags || [],
        constraints: step2Data.constraints || [],
        notes: step2Data.notes || '',
        summary: step2Data.whatItIs || '',
        isPinned: false,
        status: 'active' as const,
        trend: [5, 5, 5, 5, 5, 5, 5],
        usage: 50,
        contentType: 'tool' as const,
        aiConfidence: aiConfidence || undefined,
        lastAnalyzedAt: analysisStatus === 'success' ? new Date() : undefined,
      };

      if (toolToEdit) {
        await apiMutations.updateTool(toolToEdit.id, toolData);
      } else {
        await apiMutations.createTool(toolData);
      }

      onClose();
    } catch (error) {
      console.error('Failed to save tool:', error);
    }
  }, [step1Form, step2Form, toolToEdit, apiMutations, onClose, aiConfidence, analysisStatus]);

  // Array field helpers
  const addToArrayField = (field: 'capabilities' | 'bestFor' | 'tags' | 'constraints', value: string) => {
    if (!value.trim()) return;
    const current = step2Form.getValues(field) || [];
    step2Form.setValue(field, [...current, value.trim()]);
  };

  const removeFromArrayField = (field: 'capabilities' | 'bestFor' | 'tags' | 'constraints', index: number) => {
    const current = step2Form.getValues(field) || [];
    step2Form.setValue(field, current.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden">
        {/* Header with step indicator */}
        <div className="px-6 pt-6 pb-4 border-b bg-muted/30">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-lg">
              {toolToEdit ? 'Edit Tool' : 'Add New Tool'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {step === 1 ? 'Step 1: Identify the tool' : 'Step 2: Understand what it does'}
            </DialogDescription>
          </DialogHeader>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mt-4">
            <div className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
              step === 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              <Link2 className="w-3.5 h-3.5" />
              What
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
            <div className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
              step === 2 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              <Brain className="w-3.5 h-3.5" />
              Understand
            </div>
          </div>
        </div>

        {/* Step 1: What */}
        {step === 1 && (
          <div className="p-6 space-y-4">
            {/* URL with Analyze */}
            <div className="space-y-2">
              <Label htmlFor="url" className="text-sm">URL</Label>
              <div className="flex gap-2">
                <Input
                  id="url"
                  {...step1Form.register('url')}
                  placeholder="https://example.com"
                  className="flex-1 text-sm"
                />
                <Button
                  type="button"
                  variant={analysisStatus === 'success' ? 'default' : 'secondary'}
                  size="sm"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !step1Form.watch('url')}
                  className="min-w-[100px]"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Analyzing
                    </>
                  ) : analysisStatus === 'success' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-green-500" />
                      Done
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                      Analyze
                    </>
                  )}
                </Button>
              </div>
              {step1Form.formState.errors.url && (
                <p className="text-red-500 text-xs">{step1Form.formState.errors.url.message}</p>
              )}
              {analysisStatus === 'error' && analysisError && (
                <p className="text-amber-500 text-xs flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {analysisError}
                </p>
              )}
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm">Name</Label>
              <Input
                id="name"
                {...step1Form.register('name')}
                placeholder="e.g. ChatGPT"
                className="text-sm"
              />
              {step1Form.formState.errors.name && (
                <p className="text-red-500 text-xs">{step1Form.formState.errors.name.message}</p>
              )}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label className="text-sm">Type</Label>
              <div className="flex flex-wrap gap-1.5">
                {TOOL_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => step1Form.setValue('type', type, { shouldValidate: true })}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-full border transition-colors",
                      step1Form.watch('type') === type
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background hover:bg-muted border-border"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {step1Form.formState.errors.type && (
                <p className="text-red-500 text-xs">{step1Form.formState.errors.type.message}</p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label className="text-sm">Category</Label>
              <CategoryPicker
                categories={state.categories}
                selectedCategoryId={step1Form.watch('categoryId')}
                onSelect={(id) => step1Form.setValue('categoryId', id, { shouldValidate: true })}
                onCreateCategory={async (name, parentId) => {
                  await apiMutations.createCategory(name, parentId);
                }}
              />
              {step1Form.formState.errors.categoryId && (
                <p className="text-red-500 text-xs">{step1Form.formState.errors.categoryId.message}</p>
              )}
            </div>

            {/* AI Confidence indicator */}
            {aiConfidence !== null && (
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <Brain className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">AI Confidence:</span>
                <span className={cn(
                  "text-xs font-medium",
                  aiConfidence >= 80 ? "text-green-600" : aiConfidence >= 60 ? "text-amber-600" : "text-red-600"
                )}>
                  {aiConfidence}%
                </span>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-4 border-t">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="button" onClick={handleNextStep}>
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Understand */}
        {step === 2 && (
          <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
            {/* What It Is */}
            <div className="space-y-2">
              <Label htmlFor="whatItIs" className="text-sm">What It Is</Label>
              <Textarea
                id="whatItIs"
                {...step2Form.register('whatItIs')}
                placeholder="A brief description of what this tool is..."
                className="text-sm resize-none h-20"
              />
            </div>

            {/* Capabilities */}
            <div className="space-y-2">
              <Label className="text-sm">Capabilities</Label>
              <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                {(step2Form.watch('capabilities') || []).map((cap, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs gap-1">
                    {cap}
                    <button
                      type="button"
                      onClick={() => removeFromArrayField('capabilities', idx)}
                      className="hover:text-destructive"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newCapability}
                  onChange={(e) => setNewCapability(e.target.value)}
                  placeholder="Add a capability..."
                  className="text-sm flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addToArrayField('capabilities', newCapability);
                      setNewCapability('');
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addToArrayField('capabilities', newCapability);
                    setNewCapability('');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Best For */}
            <div className="space-y-2">
              <Label className="text-sm">Best For</Label>
              <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                {(step2Form.watch('bestFor') || []).map((item, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs gap-1">
                    {item}
                    <button
                      type="button"
                      onClick={() => removeFromArrayField('bestFor', idx)}
                      className="hover:text-destructive"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newBestFor}
                  onChange={(e) => setNewBestFor(e.target.value)}
                  placeholder="Add a use case..."
                  className="text-sm flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addToArrayField('bestFor', newBestFor);
                      setNewBestFor('');
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addToArrayField('bestFor', newBestFor);
                    setNewBestFor('');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label className="text-sm">Tags</Label>
              <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                {(step2Form.watch('tags') || []).map((tag, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs gap-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeFromArrayField('tags', idx)}
                      className="hover:text-destructive"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Add a tag..."
                  className="text-sm flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addToArrayField('tags', newTag);
                      setNewTag('');
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addToArrayField('tags', newTag);
                    setNewTag('');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Constraints/Gotchas */}
            <div className="space-y-2">
              <Label className="text-sm">Constraints / Gotchas</Label>
              <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                {(step2Form.watch('constraints') || []).map((item, idx) => (
                  <Badge key={idx} variant="destructive" className="text-xs gap-1 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20">
                    {item}
                    <button
                      type="button"
                      onClick={() => removeFromArrayField('constraints', idx)}
                      className="hover:text-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newConstraint}
                  onChange={(e) => setNewConstraint(e.target.value)}
                  placeholder="Add a limitation or gotcha..."
                  className="text-sm flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addToArrayField('constraints', newConstraint);
                      setNewConstraint('');
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addToArrayField('constraints', newConstraint);
                    setNewConstraint('');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm">Notes (Optional)</Label>
              <Textarea
                id="notes"
                {...step2Form.register('notes')}
                placeholder="Any additional observations..."
                className="text-sm resize-none h-16"
              />
            </div>

            {/* Navigation */}
            <div className="flex justify-between pt-4 border-t sticky bottom-0 bg-background">
              <Button type="button" variant="outline" onClick={handlePrevStep}>
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
              <Button type="button" onClick={handleSubmit}>
                {toolToEdit ? 'Update Tool' : 'Add Tool'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
