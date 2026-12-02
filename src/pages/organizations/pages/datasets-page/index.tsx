import React, { memo, FC, useLayoutEffect } from 'react';
import { compose } from 'redux';
import Link from '@fellesdatakatalog/link';
import type { RouteComponentProps } from 'react-router-dom';

import withDatasets, {
  Props as DatasetsProps
} from '../../../../components/with-datasets';
import withDatasetScores, {
  Props as DatasetScoresProps
} from '../../../../components/with-dataset-scores';
import withOrganization, {
  Props as OrganizationProps
} from '../../../../components/with-organization';
import withErrorBoundary from '../../../../components/with-error-boundary';
import ErrorPage from '../../../error-page';

import { getConfig } from '../../../../config';

import { getTranslateText as translate } from '../../../../lib/translateText';
import translations from '../../../../lib/localization';
import { buildSearchUrl, SearchSet } from '../../../../lib/search-url';

import { PATHNAME_GUIDANCE_METADATA } from '../../../../constants/constants';

import SC from './styled';
import {
  Dataset,
  DatasetScore,
  MetadataQualityAggregationScore,
  MetadataQualityDimensionScore,
  MetadataQualityScore
} from '../../../../types';

import {
  Filter,
  MetadataQualityDimension,
  MetadataQualityRatingCategory
} from '../../../../types/enums';
import { mapScoreToRatingCategory } from '../../../../utils/metadata-quality';

interface RouteParams {
  organizationId: string;
}

interface Props
  extends OrganizationProps,
    DatasetsProps,
    DatasetScoresProps,
    RouteComponentProps<RouteParams> {}

/**
 * Number of datasets listed in the table. The organization-wide averages come
 * from fdk-organization-bff and cover all of the organization's datasets.
 */
const DATASETS_PAGE_SIZE = 50;

const determineOrganizationRatingIcon = (score: number | undefined) => {
  switch (mapScoreToRatingCategory(score ?? 0)) {
    case MetadataQualityRatingCategory.EXCELLENT:
      return <SC.ExcellentQualityIcon />;
    case MetadataQualityRatingCategory.GOOD:
      return <SC.GoodQualityIcon />;
    case MetadataQualityRatingCategory.SUFFICIENT:
      return <SC.SufficientQualityIcon />;
    case MetadataQualityRatingCategory.POOR:
    default:
      return <SC.PoorQualityIcon />;
  }
};

export const determineRatingIcon = (
  score: MetadataQualityScore | null | undefined
) => {
  const calcScore: number = score?.score ?? 0;
  if (calcScore >= 351) {
    return <SC.ExcellentQualityIcon />;
  }
  if (calcScore >= 221) {
    return <SC.GoodQualityIcon />;
  }
  if (calcScore >= 121) {
    return <SC.SufficientQualityIcon />;
  }
  return <SC.PoorQualityIcon />;
};

export const calculateRatingPercentage = (
  score:
    | MetadataQualityScore
    | MetadataQualityDimensionScore
    | MetadataQualityAggregationScore
    | undefined
) => {
  const calcScore = score?.score ?? 0;
  const calcMaxScore = score?.max_score ?? 0;

  return calcMaxScore === 0 ? 0 : Math.round((calcScore / calcMaxScore) * 100);
};

const DatasetsPage: FC<Props> = ({
  organization,
  rating,
  organizationActions: {
    getOrganizationRequested: getOrganization,
    getOrganizationRatingRequested: getRating
  },
  datasets,
  datasetsActions: { getDatasetsRequested: getDatasets },
  datasetScores,
  datasetScoresActions: { getDatasetScoresRequested: getDatasetScores },
  match: {
    url,
    params: { organizationId }
  },
  history: { push }
}) => {
  const isTransportportal = getConfig().isNapProfile;

  useLayoutEffect(() => {
    if (organization?.organizationId !== organizationId) {
      getOrganization(organizationId);
    }

    if (rating?.organization?.organizationId !== organizationId) {
      getRating(
        organizationId,
        isTransportportal ? 'transportportal' : undefined
      );
    }
  }, []);

  useLayoutEffect(() => {
    if (
      organization &&
      organization.organizationId !== datasets?.[0]?.publisher?.organizationId
    ) {
      getDatasets({
        orgPath: organization.orgPath,
        size: DATASETS_PAGE_SIZE
      });
    }
  }, [organization?.organizationId]);

  useLayoutEffect(() => {
    if (
      datasets &&
      datasets.length > 0 &&
      datasets[0].uri !== datasetScores?.scores[0]?.dataset.id
    ) {
      getDatasetScores({ datasets: datasets.map(dataset => dataset.uri) });
    }
  }, [datasets?.[0]?.id]);

  const scores: Map<Dataset, DatasetScore> = new Map(
    Object.values(datasetScores?.scores ?? [])
      .filter(score =>
        datasets.find(dataset => dataset.uri === score.dataset.id)
      )
      .map(score => [
        datasets.find(dataset => dataset.uri === score.dataset.id)!,
        score
      ])
  );

  const organizationRating =
    rating?.organization?.organizationId === organizationId ? rating : null;
  const quality = organizationRating?.datasets?.quality;
  const totalDatasets = organizationRating?.datasets?.totalCount ?? 0;
  const shownDatasets = datasets?.length ?? 0;

  const organizationDimensionPercentage = (dimension: string) => {
    const percentage = quality?.dimensions?.find(
      ({ id }) => id === dimension
    )?.percentage;
    return percentage === undefined ? '–' : `${percentage}%`;
  };

  return (
    <SC.DatasetsPage id='content' className='container'>
      <SC.Title>
        {translations.formatString(
          translations.metadataQualityPage.organizationDatasetCatalogPageTitle,
          {
            organizationName:
              translate(organization?.prefLabel) ||
              translate(organization?.name) ||
              ''
          }
        )}
      </SC.Title>
      <SC.Subtitle>
        {
          translations.metadataQualityPage
            .organizationDatasetCatalogPageSubtitle
        }
      </SC.Subtitle>
      <SC.Section>
        {totalDatasets > shownDatasets && shownDatasets > 0 && (
          <SC.TruncationNotice>
            {translations.formatString(
              translations.metadataQualityPage.datasetsShownOfTotal,
              { shown: shownDatasets, total: totalDatasets }
            )}
            <Link
              href={buildSearchUrl(SearchSet.DATASETS, {
                [Filter.ORGPATH]: organization?.orgPath
              })}
            >
              {translations.metadataQualityPage.seeAllDatasetsInSearch}
            </Link>
          </SC.TruncationNotice>
        )}
        <SC.Table>
          <SC.TableHead>
            <tr>
              <th scope='col'>
                {translations.metadataQualityPage.datasetTitle}
              </th>
              <th scope='col'>
                {translations.metadataQualityPage.metadataQuality}
              </th>
              <th scope='col'>
                {translations.metadataQualityPage.dimension.accessibility}
              </th>
              <th scope='col'>
                {translations.metadataQualityPage.dimension.findability}
              </th>
              <th scope='col'>
                {translations.metadataQualityPage.dimension.interoperability}
              </th>
              <th scope='col'>
                {translations.metadataQualityPage.dimension.contextuality}
              </th>
              <th scope='col'>
                {translations.metadataQualityPage.dimension.reusability}
              </th>
            </tr>
          </SC.TableHead>
          {datasetScores && (
            <SC.TableBody>
              {Array.from(scores.entries()).map(([dataset, score]) => (
                <tr
                  key={dataset.id}
                  onClick={() => push(`${url}/${dataset.id}`)}
                >
                  <td>{translate(dataset.title)}</td>
                  <td>
                    <SC.MetadataCellContents>
                      {determineRatingIcon(score.dataset)}
                      <span>{calculateRatingPercentage(score.dataset)}%</span>
                    </SC.MetadataCellContents>
                  </td>
                  <td>
                    {calculateRatingPercentage(
                      score.dataset?.dimensions?.find(
                        ({ id }) =>
                          id === MetadataQualityDimension.ACCESSIBILITY
                      )
                    )}
                    %
                  </td>
                  <td>
                    {calculateRatingPercentage(
                      score.dataset?.dimensions?.find(
                        ({ id }) => id === MetadataQualityDimension.FINDABILITY
                      )
                    )}
                    %
                  </td>
                  <td>
                    {calculateRatingPercentage(
                      score.dataset?.dimensions?.find(
                        ({ id }) =>
                          id === MetadataQualityDimension.INTEROPERABILITY
                      )
                    )}
                    %
                  </td>
                  <td>
                    {calculateRatingPercentage(
                      score.dataset?.dimensions?.find(
                        ({ id }) =>
                          id === MetadataQualityDimension.CONTEXTUALITY
                      )
                    )}
                    %
                  </td>
                  <td>
                    {calculateRatingPercentage(
                      score.dataset?.dimensions?.find(
                        ({ id }) => id === MetadataQualityDimension.REUSABILITY
                      )
                    )}
                    %
                  </td>
                </tr>
              ))}
            </SC.TableBody>
          )}
        </SC.Table>
        {quality && (
          <SC.RatingSummary>
            <div>
              {translations.metadataQualityPage.averageRatingForOrganization}
            </div>
            <SC.MetadataCellContents>
              {determineOrganizationRatingIcon(quality.score)}
              <span>{quality.percentage}%</span>
            </SC.MetadataCellContents>
            {[
              MetadataQualityDimension.ACCESSIBILITY,
              MetadataQualityDimension.FINDABILITY,
              MetadataQualityDimension.INTEROPERABILITY,
              MetadataQualityDimension.CONTEXTUALITY,
              MetadataQualityDimension.REUSABILITY
            ].map(dimension => (
              <div key={dimension}>
                {organizationDimensionPercentage(dimension)}
              </div>
            ))}
          </SC.RatingSummary>
        )}
      </SC.Section>
      <SC.Section>
        <SC.FrequentlyAskedQuestions>
          <SC.Question>
            <h3>
              {translations.metadataQualityPage.whatIsMetadataQualityFaqTitle}
            </h3>
            <p>
              {
                translations.metadataQualityPage
                  .whatIsMetadataQualityFaqDescription
              }
            </p>
            <Link href={PATHNAME_GUIDANCE_METADATA}>
              {translations.metadataQualityPage.whatIsMetadataQualityFaqLink}
            </Link>
          </SC.Question>
        </SC.FrequentlyAskedQuestions>
      </SC.Section>
    </SC.DatasetsPage>
  );
};

export default compose<FC>(
  memo,
  withOrganization,
  withDatasets,
  withDatasetScores,
  withErrorBoundary(ErrorPage)
)(DatasetsPage);
