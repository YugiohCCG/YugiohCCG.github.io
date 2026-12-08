-- Drytron Epsilon Tyl
local s=c259851939
local ID=259851939
local DRYTRON=0x154
local PROMPTS=133851939

function s.initial_effect(c)
	c:EnableReviveLimit()

	local restriction=Effect.CreateEffect(c)
	restriction:SetType(EFFECT_TYPE_SINGLE)
	restriction:SetProperty(EFFECT_FLAG_CANNOT_DISABLE+EFFECT_FLAG_UNCOPYABLE)
	restriction:SetCode(EFFECT_SPSUMMON_CONDITION)
	restriction:SetValue(s.summon_allowed)
	c:RegisterEffect(restriction)

	local summon=aux.AddDrytronSpSummonEffect(c,s.search_operation)
	summon:SetDescription(aux.Stringid(PROMPTS,0))
	summon:SetCategory(CATEGORY_SPECIAL_SUMMON+CATEGORY_SEARCH+CATEGORY_TOHAND)
	summon:SetCountLimit(1,ID)
end

function s.summon_allowed(e,se)
	return se and se:GetHandler():IsSetCard(DRYTRON)
end

function s.search_filter(c)
	return c:IsSetCard(DRYTRON) and c:IsType(TYPE_SPELL+TYPE_TRAP) and c:IsAbleToHand()
end

function s.search_operation(e,tp)
	local candidates=Duel.GetMatchingGroup(s.search_filter,tp,LOCATION_DECK,0,nil)
	if candidates:GetCount()==0 or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
	Duel.BreakEffect()
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
	local selected=candidates:Select(tp,1,1,nil)
	if Duel.SendtoHand(selected,nil,REASON_EFFECT)>0 then
		Duel.ConfirmCards(1-tp,selected)
	end
end
