import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

export async function POST(request: NextRequest) {
  try {
    const { message, type = 'text' } = await request.json()

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    const zai = await ZAI.create()

    if (type === 'code') {
      // Code generation
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are Arval, a expert programmer. Generate clean, well-commented code based on the user request. Always provide the code in a single code block with the appropriate language specified. Be concise and practical.'
          },
          {
            role: 'user',
            content: `Generate code for: ${message}`
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      })

      const response = completion.choices[0]?.message?.content || 'Sorry, I could not generate code.'
      
      // Extract code block and language
      const codeBlockMatch = response.match(/```(\w+)?\n([\s\S]*?)\n```/)
      const language = codeBlockMatch?.[1] || 'text'
      const code = codeBlockMatch?.[2] || response

      return NextResponse.json({
        response: 'Here is the generated code:',
        type: 'code',
        code: {
          language,
          code
        }
      })

    } else if (type === 'image') {
      // Image generation - generate 4 images
      try {
        const imagePromises = []
        for (let i = 0; i < 4; i++) {
          imagePromises.push(
            zai.images.generations.create({
              prompt: message,
              size: '512x512'
            })
          )
        }

        const imageResponses = await Promise.all(imagePromises)
        const images = imageResponses.map(response => {
          const base64Data = response.data[0]?.base64
          return base64Data ? `data:image/png;base64,${base64Data}` : null
        }).filter(Boolean)

        if (images.length === 0) {
          throw new Error('Failed to generate images')
        }

        return NextResponse.json({
          response: `I've generated ${images.length} images based on your request: "${message}". Select your favorite one!`,
          type: 'image-generation',
          images,
          selectedImage: images[0] // Auto-select first image initially
        })
      } catch (imageError) {
        console.error('Image generation error:', imageError)
        return NextResponse.json({
          response: `I tried to generate images for "${message}" but encountered an error. Please try again with a different description.`,
          type: 'text'
        })
      }

    } else {
      // Regular text chat
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are Arval, a personal AI assistant. You are helpful, friendly, and professional. You provide accurate and concise responses to help users with their questions and tasks. You can also help with code generation and image generation when requested.'
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })

      const response = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.'

      return NextResponse.json({ response, type: 'text' })
    }

  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Failed to process your request' },
      { status: 500 }
    )
  }
}