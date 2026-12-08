--Azamina Forest
local s,id=GetID()
local PROMPTS=133132086
local AZAMINA=0x1bc
local WHITE_FOREST=0x1b1
local SPOILS=0x19e
local SUPPRESSED=LOCATION_HAND|LOCATION_ONFIELD|LOCATION_GRAVE
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetCountLimit(1,id,EFFECT_COUNT_CODE_OATH)
 activate:SetOperation(s.set_operation)
 c:RegisterEffect(activate)
 local disable=Effect.CreateEffect(c)
 disable:SetType(EFFECT_TYPE_FIELD)
 disable:SetCode(EFFECT_DISABLE)
 disable:SetRange(LOCATION_FZONE)
 disable:SetTargetRange(LOCATION_ONFIELD,0)
 disable:SetTarget(function(e,c) return s.white_only(c) end)
 c:RegisterEffect(disable)
 local disabled_effects=disable:Clone()
 disabled_effects:SetCode(EFFECT_DISABLE_EFFECT)
 c:RegisterEffect(disabled_effects)
 local chain=Effect.CreateEffect(c)
 chain:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
 chain:SetRange(LOCATION_FZONE)
 chain:SetCode(EVENT_CHAIN_SOLVING)
 chain:SetOperation(s.disable_chain)
 c:RegisterEffect(chain)
 local add=Effect.CreateEffect(c)
 add:SetDescription(aux.Stringid(PROMPTS,2))
 add:SetCategory(CATEGORY_REMOVE|CATEGORY_SEARCH|CATEGORY_TOHAND)
 add:SetType(EFFECT_TYPE_IGNITION)
 add:SetRange(LOCATION_FZONE)
 add:SetCountLimit(1)
 add:SetTarget(s.add_target)
 add:SetOperation(s.add_operation)
 c:RegisterEffect(add)
end
function s.white_only(c)
 return c:IsSetCard(WHITE_FOREST) and not c:IsSetCard(AZAMINA)
end
function s.disable_chain(e,tp,eg,ep,ev,re,r,rp)
 if rp==tp and re and (re:GetActivateLocation()&SUPPRESSED)~=0
  and s.white_only(re:GetHandler()) then Duel.NegateEffect(ev) end
end
function s.settable(c)
 return c:IsSetCard(SPOILS) and c:IsType(TYPE_SPELL|TYPE_TRAP) and c:IsSSetable()
end
function s.apply_lock(e,tc)
 local lock=Effect.CreateEffect(e:GetHandler())
 lock:SetType(EFFECT_TYPE_SINGLE)
 lock:SetProperty(EFFECT_FLAG_CLIENT_HINT|EFFECT_FLAG_SET_AVAILABLE)
 lock:SetDescription(aux.Stringid(PROMPTS,1))
 lock:SetCode(EFFECT_CANNOT_TRIGGER)
 lock:SetReset(RESET_EVENT|RESETS_STANDARD)
 tc:RegisterEffect(lock)
 local cost=lock:Clone()
 cost:SetProperty(EFFECT_FLAG_SET_AVAILABLE)
 cost:SetCode(EFFECT_CANNOT_TO_GRAVE_AS_COST)
 tc:RegisterEffect(cost)
end
function s.compatible_sets(card,first,free)
 if card==first then return false end
 if first:IsType(TYPE_FIELD) then return not card:IsType(TYPE_FIELD) end
 return card:IsType(TYPE_FIELD) or free>=2
end
function s.set_operation(e,tp)
 if not e:GetHandler():IsRelateToEffect(e) then return end
 local free=Duel.GetLocationCount(tp,LOCATION_SZONE)
 local pool=Duel.GetMatchingGroup(aux.NecroValleyFilter(s.settable),tp,LOCATION_DECK|LOCATION_GRAVE,0,nil)
 local first_pool=pool:Filter(function(card) return pool:IsExists(s.compatible_sets,1,nil,card,free) end,nil)
 if #first_pool==0 or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,0)) then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local first=first_pool:Select(tp,1,1,nil):GetFirst()
 if not first then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local second=pool:Filter(s.compatible_sets,nil,first,free):Select(tp,1,1,nil):GetFirst()
 if not second then return end
 local selected=Group.FromCards(first,second)
 if Duel.SSet(tp,selected)==0 then return end
 for tc in aux.Next(selected) do
  if tc:IsLocation(LOCATION_SZONE|LOCATION_FZONE) and tc:IsFacedown() and tc:IsControler(tp) then s.apply_lock(e,tc) end
 end
end
function s.banishable(c)
 return c:IsSetCard(WHITE_FOREST) and c:IsAbleToRemove()
end
function s.searchable(c)
 return c:IsSetCard(AZAMINA) and c:IsType(TYPE_SPELL|TYPE_TRAP) and c:IsAbleToHand()
end
function s.add_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local filter=aux.NecroValleyFilter(s.banishable)
 if chk==0 then
  return Duel.IsExistingMatchingCard(filter,tp,SUPPRESSED|LOCATION_DECK,LOCATION_ONFIELD|LOCATION_GRAVE,1,nil)
   and Duel.IsExistingMatchingCard(s.searchable,tp,LOCATION_DECK,0,1,nil)
 end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,tp,LOCATION_DECK)
end
function s.add_operation(e,tp)
 if not e:GetHandler():IsRelateToEffect(e) then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_REMOVE)
 local tc=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.banishable),tp,SUPPRESSED|LOCATION_DECK,LOCATION_ONFIELD|LOCATION_GRAVE,1,1,nil):GetFirst()
 if not tc or Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==0 or not tc:IsLocation(LOCATION_REMOVED) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
 local g=Duel.SelectMatchingCard(tp,s.searchable,tp,LOCATION_DECK,0,1,1,nil)
 if #g>0 and Duel.SendtoHand(g,nil,REASON_EFFECT)>0 and g:GetFirst():IsLocation(LOCATION_HAND) then Duel.ConfirmCards(1-tp,g) end
end
