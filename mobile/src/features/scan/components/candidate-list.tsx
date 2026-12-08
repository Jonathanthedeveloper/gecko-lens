import { useRouter } from 'expo-router'
import { ListGroup, Separator } from 'heroui-native'
import { Fragment } from 'react'
import { TokenAvatar } from '@/components/ui/token-avatar'
import { short, usd } from '@/lib/format'
import type { Candidate } from '../types'

export function CandidateList({ candidates }: { candidates: Candidate[] }) {
  const router = useRouter()
  return (
    <ListGroup>
      {candidates.map((c, i) => (
        <Fragment key={c.mint}>
          {i ? <Separator className="mx-4" /> : null}
          <ListGroup.Item onPress={() => router.replace(`/token/${c.mint}`)}>
            <ListGroup.ItemPrefix>
              <TokenAvatar uri={c.imageUrl} symbol={c.symbol} />
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle>
                {c.symbol} · {c.name}
              </ListGroup.ItemTitle>
              <ListGroup.ItemDescription>
                {short(c.mint)} · liquidity {usd(c.liquidityUsd)}
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix />
          </ListGroup.Item>
        </Fragment>
      ))}
    </ListGroup>
  )
}
