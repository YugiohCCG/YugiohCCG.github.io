--An Axolittle Bowl
local s,id=GetID()
local PROMPTS=133266436
local THE_AXOLITTLE=259473393
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259811549,259649995}
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetCategory(CATEGORY_SPECIAL_SUMMON)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetCountLimit(1,id)
 activate:SetCondition(s.from_hand)
 activate:SetTarget(s.summon_target)
 activate:SetOperation(s.summon_operation)
 c:RegisterEffect(activate)
 local bounce=Effect.CreateEffect(c)
 bounce:SetDescription(aux.Stringid(PROMPTS,1))
 bounce:SetCategory(CATEGORY_TOHAND)
 bounce:SetType(EFFECT_TYPE_IGNITION)
 bounce:SetRange(LOCATION_GRAVE)
 bounce:SetCountLimit(1,id+1)
 bounce:SetCost(aux.bfgcost)
 bounce:SetTarget(s.bounce_target)
 bounce:SetOperation(s.bounce_operation)
 c:RegisterEffect(bounce)
end
function s.from_hand(e)
 local c=e:GetHandler()
 return c:IsLocation(LOCATION_HAND) or c:IsStatus(STATUS_ACT_FROM_HAND)
end
function s.summonable(c,e,tp)
 return c:IsCode(THE_AXOLITTLE) and c:IsCanBeSpecialSummoned(e,0,tp,false,false)
end
function s.settable(c)
 return c:IsCode(table.unpack(AXOLITTLE)) and c:IsType(TYPE_SPELL) and c:IsSSetable()
end
function s.summon_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then
  return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and Duel.GetLocationCount(tp,LOCATION_SZONE)>0
   and Duel.IsExistingMatchingCard(s.summonable,tp,LOCATION_DECK,0,1,nil,e,tp)
   and Duel.IsExistingMatchingCard(s.settable,tp,LOCATION_DECK,0,1,nil)
 end
 Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,nil,1,tp,LOCATION_DECK)
end
function s.summon_operation(e,tp)
 if Duel.GetLocationCount(tp,LOCATION_MZONE)<=0 then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SPSUMMON)
 local monster=Duel.SelectMatchingCard(tp,s.summonable,tp,LOCATION_DECK,0,1,1,nil,e,tp):GetFirst()
 if not monster or Duel.SpecialSummon(monster,0,tp,tp,false,false,POS_FACEUP)==0 then return end
 if Duel.GetLocationCount(tp,LOCATION_SZONE)<=0 then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local spell=Duel.SelectMatchingCard(tp,s.settable,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
 if not spell or Duel.SSet(tp,spell)==0 then return end
 local lock=Effect.CreateEffect(e:GetHandler())
 lock:SetDescription(aux.Stringid(PROMPTS,2))
 lock:SetType(EFFECT_TYPE_SINGLE)
 lock:SetCode(EFFECT_CANNOT_TRIGGER)
 lock:SetProperty(EFFECT_FLAG_CLIENT_HINT)
 lock:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END)
 spell:RegisterEffect(lock)
end
function s.bounceable(c)
 return c:IsType(TYPE_SPELL|TYPE_TRAP) and c:IsAbleToHand()
end
function s.bounce_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(s.bounceable,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,nil) end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,PLAYER_ALL,LOCATION_ONFIELD)
end
function s.bounce_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_RTOHAND)
 local group=Duel.SelectMatchingCard(tp,s.bounceable,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,1,nil)
 if #group>0 then Duel.SendtoHand(group,nil,REASON_EFFECT) end
end
