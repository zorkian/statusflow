import Anthropic from '@anthropic-ai/sdk';
import type { UpdateWithDetails, RoleLevel } from '../types';

export class ClaudeService {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  /**
   * Summarize a collection of updates into an executive briefing
   */
  async summarizeUpdates(
    updates: UpdateWithDetails[],
    context: { roleName: RoleLevel; teamName: string }
  ): Promise<string> {
    if (updates.length === 0) {
      return 'No updates to summarize.';
    }

    const updatesText = updates
      .map(
        (u) => `
Project: ${u.project_name}
Author: ${u.author_name} (${u.author_role})
Status: ${u.rag_status.toUpperCase()}
Accomplishments: ${u.accomplishments}
Blockers: ${u.blockers || 'None'}
Next Steps: ${u.next_steps || 'None'}
---`
      )
      .join('\n');

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `You are an executive briefing assistant. Summarize the following status updates for a ${context.roleName} overseeing ${context.teamName}.

Focus on:
1. Key accomplishments and wins
2. Critical blockers needing attention (especially RED items)
3. Important upcoming milestones
4. Cross-team dependencies or themes

Be concise but comprehensive. Use bullet points. Highlight anything requiring immediate attention.

UPDATES:
${updatesText}`,
        },
      ],
    });

    const content = response.content[0];
    return content.type === 'text' ? content.text : '';
  }

  /**
   * Help improve or write a status update
   */
  async improveUpdate(
    draft: {
      accomplishments?: string;
      blockers?: string;
      next_steps?: string;
    },
    instruction: string
  ): Promise<{
    accomplishments: string;
    blockers: string;
    next_steps: string;
  }> {
    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `Help improve this status update based on the instruction.

CURRENT DRAFT:
Accomplishments: ${draft.accomplishments || '(empty)'}
Blockers: ${draft.blockers || '(empty)'}
Next Steps: ${draft.next_steps || '(empty)'}

INSTRUCTION: ${instruction}

Respond ONLY with valid JSON in this exact format, no other text:
{
  "accomplishments": "improved accomplishments text",
  "blockers": "improved blockers text",
  "next_steps": "improved next steps text"
}

Guidelines:
- Be specific and quantify when possible
- Use action verbs
- Keep each section focused and concise
- Maintain professional tone`,
        },
      ],
    });

    const text = response.content[0];
    if (text.type !== 'text') {
      return {
        accomplishments: draft.accomplishments || '',
        blockers: draft.blockers || '',
        next_steps: draft.next_steps || '',
      };
    }

    try {
      // Extract JSON from the response (handle markdown code blocks)
      let jsonStr = text.text.trim();
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```$/g, '').trim();
      }
      return JSON.parse(jsonStr);
    } catch {
      // Return original if parsing fails
      return {
        accomplishments: draft.accomplishments || '',
        blockers: draft.blockers || '',
        next_steps: draft.next_steps || '',
      };
    }
  }

  /**
   * Check if updates match rollup criteria
   */
  async batchMatchUpdates(
    updates: UpdateWithDetails[],
    criteria: string
  ): Promise<Array<{ updateId: string; matches: boolean; score: number }>> {
    if (updates.length === 0) {
      return [];
    }

    const updatesText = updates
      .map(
        (u, i) => `
[${i}] Project: ${u.project_name}
Accomplishments: ${u.accomplishments}
Blockers: ${u.blockers || 'None'}
RAG: ${u.rag_status}`
      )
      .join('\n---\n');

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: `For each numbered update, determine if it matches the following criteria: "${criteria}"

UPDATES:
${updatesText}

Respond ONLY with a valid JSON array, no other text:
[{"index": 0, "matches": true, "score": 0.9}, {"index": 1, "matches": false, "score": 0.1}, ...]

Score should be 0.0-1.0 indicating confidence/relevance.`,
        },
      ],
    });

    const text = response.content[0];
    if (text.type !== 'text') {
      return updates.map((u) => ({ updateId: u.id, matches: false, score: 0 }));
    }

    try {
      // Extract JSON from the response
      let jsonStr = text.text.trim();
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```$/g, '').trim();
      }
      const parsed = JSON.parse(jsonStr) as Array<{
        index: number;
        matches: boolean;
        score: number;
      }>;

      return parsed.map((p) => ({
        updateId: updates[p.index].id,
        matches: p.matches,
        score: p.score,
      }));
    } catch {
      return updates.map((u) => ({ updateId: u.id, matches: false, score: 0 }));
    }
  }
}
